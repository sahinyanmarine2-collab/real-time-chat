import { useEffect, useRef, useState } from "react";
import { apiRequest } from "./api";
import { createSocketConnection } from "./socket";

const QUICK_EMOJIS = [
  "😊", "😂", "❤️", "🔥", "👍", "🙏",
  "🎉", "✨", "😎", "🥳", "😍", "🤔",
  "😢", "😡", "👏", "💯", "🫶", "💬",
];

const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun.services.mozilla.com" },
  ],
};

const chatEffectsCss = `
@keyframes vibeMsgPop {
  0% { opacity: 0; transform: translateY(10px) scale(0.97); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes vibeDropdownIn {
  0% { opacity: 0; transform: translateY(-6px) scale(0.985); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes vibeEmojiPop {
  0% { opacity: 0; transform: translateY(8px) scale(0.95); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes vibeOnlinePulse {
  0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.55); }
  70% { box-shadow: 0 0 0 7px rgba(34, 197, 94, 0); }
  100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
}
.vibe-msg-anim {
  animation: vibeMsgPop 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.vibe-dropdown-anim {
  animation: vibeDropdownIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}
.vibe-emoji-panel {
  animation: vibeEmojiPop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.vibe-online-dot {
  animation: vibeOnlinePulse 2.2s infinite;
}
.vibe-chat-item {
  transition: transform 0.15s ease, background 0.18s ease, box-shadow 0.18s ease;
}
.vibe-chat-item:hover {
  transform: translateX(2px);
}
.vibe-emoji-btn {
  transition: transform 0.14s ease, background 0.14s ease;
}
.vibe-emoji-btn:hover {
  transform: scale(1.22);
  background: #eef2ff !important;
}
.vibe-send-btn {
  transition: transform 0.15s ease, box-shadow 0.2s ease, filter 0.2s ease;
}
.vibe-send-btn:hover {
  transform: translateY(-1.5px);
  box-shadow: 0 14px 26px -8px rgba(79, 70, 229, 0.62) !important;
  filter: brightness(1.05);
}
.vibe-send-btn:active {
  transform: translateY(1px) scale(0.98);
}
`;

function getId(item) {
  if (!item) return "";
  if (typeof item === "string") return item;
  return item._id || item.id || "";
}

function normalizeDigits(value = "") {
  return String(value).replace(/\D+/g, "");
}

function formatDisplayPhone(rawPhone = "") {
  const digits = normalizeDigits(rawPhone);
  if (!digits) return "";
  if (digits.startsWith("374") && digits.length === 11) {
    return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return rawPhone;
}

function extractChatObject(payload) {
  if (!payload || typeof payload !== "object") return null;
  if (payload.chat && typeof payload.chat === "object") return payload.chat;
  if (
    payload.data &&
    typeof payload.data === "object" &&
    !Array.isArray(payload.data)
  ) {
    return payload.data.chat || payload.data;
  }
  return payload;
}

function getOtherParticipant(chat, currentUserId, usersList = []) {
  const rawUsers = chat?.participants || chat?.users || chat?.members || [];
  if (!Array.isArray(rawUsers) || rawUsers.length === 0) return null;

  const otherRaw =
    rawUsers.find((u) => getId(u) && getId(u) !== currentUserId) || rawUsers[0];
  const otherId = getId(otherRaw);
  const fromList = usersList.find((u) => getId(u) === otherId);

  if (typeof otherRaw === "object" && otherRaw !== null) {
    return { ...fromList, ...otherRaw };
  }
  return fromList || (otherId ? { _id: otherId } : null);
}

function resolveChatTitle(chat, currentUserId, usersList = []) {
  if (!chat) return "Չաթ";
  if (chat.isGroupChat && chat.chatName) {
    return chat.chatName;
  }

  const other = getOtherParticipant(chat, currentUserId, usersList);
  if (other?.username || other?.name || other?.email) {
    return other.username || other.name || other.email;
  }
  if (other?.phone || other?.phoneNumber) {
    return formatDisplayPhone(other.phone || other.phoneNumber);
  }

  if (chat.chatName && chat.chatName !== "sender") {
    return chat.chatName;
  }

  const cid = getId(chat);
  return cid ? `Չաթ ${cid.slice(-5)}` : "Չաթ";
}

function findExistingDirectChat(chats, targetUserId) {
  if (!targetUserId || !Array.isArray(chats)) return null;
  return (
    chats.find((c) => {
      if (c.isGroupChat) return false;
      const parts = c.participants || c.users || c.members || [];
      return Array.isArray(parts) && parts.some((p) => getId(p) === targetUserId);
    }) || null
  );
}

function formatTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatPage({ auth, onLogout }) {
  const { token, user } = auth;
  const currentUserId = getId(user);

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [deleteMenuMsgId, setDeleteMenuMsgId] = useState(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const voiceTimerRef = useRef(null);
  const voiceStartTimeRef = useRef(null);
  const [focusedInput, setFocusedInput] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Տեսազանգի վիճակներ
  const [callState, setCallState] = useState("idle"); // "idle" | "calling" | "incoming" | "connected"
  const [callPeerId, setCallPeerId] = useState("");
  const [callPeerName, setCallPeerName] = useState("");
  const [incomingOffer, setIncomingOffer] = useState(null);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [usersList, setUsersList] = useState([]);
  const [usersEndpointAvailable, setUsersEndpointAvailable] = useState(true);

  const [typingText, setTypingText] = useState("");
  const [onlineIds, setOnlineIds] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );
  const [mobileView, setMobileView] = useState("list"); // "list" | "chat"

  const socketRef = useRef(null);
  const selectedChatIdRef = useRef("");

  const chatWallpaperStyle = (() => {
    const raw = String((selectedChat && (selectedChat._id || selectedChat.id)) || "0");
    const idx = raw.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % 4;
    const themes = [
      {
        backgroundColor: "#fdf7fb",
        backgroundImage:
          "radial-gradient(circle at 15% 18%, rgba(244, 114, 182, 0.24), transparent 45%), radial-gradient(circle at 85% 22%, rgba(192, 132, 252, 0.25), transparent 46%), linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(245,243,255,0.58) 100%)",
      },
      {
        backgroundColor: "#faf6ff",
        backgroundImage:
          "radial-gradient(circle at 82% 16%, rgba(168, 85, 247, 0.24), transparent 45%), radial-gradient(circle at 20% 80%, rgba(249, 168, 212, 0.30), transparent 48%), linear-gradient(180deg, rgba(253,242,248,0.68) 0%, rgba(255,255,255,0.78) 100%)",
      },
      {
        backgroundColor: "#fff6fa",
        backgroundImage:
          "radial-gradient(circle at 25% 15%, rgba(251, 207, 232, 0.38), transparent 46%), radial-gradient(circle at 78% 76%, rgba(221, 214, 254, 0.35), transparent 48%), linear-gradient(135deg, #ffffff 0%, #fdf2f8 50%, #f5f3ff 100%)",
      },
      {
        backgroundColor: "#f9f5ff",
        backgroundImage:
          "radial-gradient(circle at 50% 12%, rgba(216, 180, 254, 0.30), transparent 45%), radial-gradient(circle at 12% 85%, rgba(244, 114, 182, 0.22), transparent 46%), linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(252,231,243,0.48) 100%)",
      },
    ];
    return themes[idx];
  })();

  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageInputRef = useRef(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnRef = useRef(null);
  const callPeerIdRef = useRef("");
  const pendingCandidatesRef = useRef([]);

  useEffect(() => {
    callPeerIdRef.current = callPeerId;
  }, [callPeerId]);

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth <= 768);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    selectedChatIdRef.current = getId(selectedChat);
    setShowEmojiPicker(false);
  }, [selectedChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadChats() {
    try {
      setError("");
      const data = await apiRequest("/chats", { token });
      const list = Array.isArray(data)
        ? data
        : data.chats || data.data || [];
      setChats(list);

      if (list.length > 0) {
        const currentSelectedId = selectedChatIdRef.current;
        if (!currentSelectedId) {
          setSelectedChat(list[0]);
        } else {
          const updatedSelected = list.find((c) => getId(c) === currentSelectedId);
          if (updatedSelected) {
            setSelectedChat(updatedSelected);
          }
        }
      }
      return list;
    } catch (err) {
      setError(err.message);
      return [];
    }
  }

  async function loadUsers(query = "") {
    try {
      const digitsOnly = normalizeDigits(query);
      const effectiveQuery =
        digitsOnly.length >= 3 && !/[a-zA-Z@հ-ֆԱ-Ֆ]/.test(query)
          ? ""
          : query.trim();
      const suffix = effectiveQuery
        ? `?search=${encodeURIComponent(effectiveQuery)}`
        : "";
      const data = await apiRequest(`/users${suffix}`, { token });
      const list = Array.isArray(data)
        ? data
        : data.users || data.data || [];
      const filtered = list.filter(
        (u) => getId(u) && getId(u) !== currentUserId
      );
      setUsersList(filtered);
      setUsersEndpointAvailable(true);
    } catch {
      setUsersEndpointAvailable(false);
    }
  }

  async function loadMessages(chatId) {
    if (!chatId) {
      setMessages([]);
      return;
    }
    try {
      setError("");
      const data = await apiRequest(`/messages/${chatId}`, { token });
      const list = Array.isArray(data)
        ? data
        : data.messages || data.data || [];
      setMessages(list);
    } catch (err) {
      setError(err.message);
    }
  }

  async function flushPendingCandidates(pc) {
    if (!pc || !pc.remoteDescription || pendingCandidatesRef.current.length === 0) return;
    const queue = [...pendingCandidatesRef.current];
    pendingCandidatesRef.current = [];
    for (const c of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // անտեսել հնացած candidate-ները
      }
    }
  }

  function cleanupCallMedia() {
    pendingCandidatesRef.current = [];
    if (peerConnRef.current) {
      peerConnRef.current.close();
      peerConnRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setMicMuted(false);
    setCamOff(false);
    setIncomingOffer(null);
    setCallPeerId("");
    setCallPeerName("");
    setCallState("idle");
  }

  async function initLocalMedia() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Բրաուզերը չի աջակցում տեսախցիկ/միկրոֆոն կամ պահանջվում է HTTPS/localhost");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }
    return stream;
  }

  function createPeerConnection(targetUserId) {
    const pc = new RTCPeerConnection(RTC_CONFIG);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit("ice_candidate", {
          toUserId: targetUserId,
          candidate: event.candidate,
        });
      }
    };

    peerConnRef.current = pc;
    return pc;
  }

  async function startVideoCall() {
    const other = getOtherParticipant(selectedChat, currentUserId, usersList);
    const targetId = getId(other);
    const targetName = resolveChatTitle(selectedChat, currentUserId, usersList);

    if (!targetId) {
      setError("Զրուցակիցը չի գտնվել տեսազանգ սկսելու համար");
      return;
    }

    try {
      setError("");
      setCallPeerId(targetId);
      setCallPeerName(targetName);
      setCallState("calling");

      await initLocalMedia();
      const pc = createPeerConnection(targetId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socketRef.current?.emit("call_user", {
        toUserId: targetId,
        fromUserId: currentUserId,
        fromName: user?.username || user?.name || user?.email || "Օգտատեր",
        offer,
      });
    } catch (err) {
      cleanupCallMedia();
      setError(err.message || "Չհաջողվեց միացնել տեսախցիկը կամ միկրոֆոնը");
    }
  }

  async function acceptIncomingCall() {
    if (!incomingOffer || !callPeerId) return;

    try {
      setError("");
      await initLocalMedia();
      const pc = createPeerConnection(callPeerId);
      await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
      await flushPendingCandidates(pc);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socketRef.current?.emit("accept_call", {
        toUserId: callPeerId,
        fromUserId: currentUserId,
        answer,
      });

      setCallState("connected");
      setIncomingOffer(null);
    } catch (err) {
      cleanupCallMedia();
      setError(err.message || "Չհաջողվեց ընդունել տեսազանգը");
    }
  }

  function rejectOrEndCall() {
    const peerId = callPeerIdRef.current;
    if (peerId && socketRef.current) {
      socketRef.current.emit("end_call", { toUserId: peerId });
    }
    cleanupCallMedia();
  }

  function toggleMic() {
    if (!localStreamRef.current) return;
    const nextMuted = !micMuted;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
  }

  function toggleCamera() {
    if (!localStreamRef.current) return;
    const nextOff = !camOff;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    setCamOff(nextOff);
  }

  useEffect(() => {
    loadChats();
    loadUsers("");
  }, [token]);

  useEffect(() => {
    if (!usersEndpointAvailable) return;
    const timer = setTimeout(() => {
      loadUsers(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, usersEndpointAvailable]);

  useEffect(() => {
    const chatId = getId(selectedChat);
    loadMessages(chatId);
    setTypingText("");
    if (chatId && socketRef.current) {
      socketRef.current.emit("join_chat", { chatId });
    }
  }, [selectedChat]);

  useEffect(() => {
    const socket = createSocketConnection(token);
    socketRef.current = socket;

    socket.on("connect", () => {
      setStatusMsg("Միացված է");
    });

    socket.on("disconnect", () => {
      setStatusMsg("Անջատված է");
    });

    socket.on("message_received", (payload) => {
      const msg = payload?.message || payload?.data || payload;
      const msgChatId = msg?.chatId || msg?.chat?._id || msg?.chat;

      if (msgChatId && msgChatId === selectedChatIdRef.current) {
        setMessages((prev) => {
          const msgId = getId(msg);
          if (msgId && prev.some((m) => getId(m) === msgId)) return prev;
          return [...prev, msg];
        });
      }

      setChats((prev) =>
        prev.map((c) =>
          getId(c) === msgChatId
            ? { ...c, latestMessage: msg, updatedAt: new Date().toISOString() }
            : c
        )
      );
    });

    socket.on("typing", (payload) => {
      const chatId = payload?.chatId || payload;
      const senderId = payload?.userId || payload?.senderId || "";
      if (chatId === selectedChatIdRef.current && senderId !== currentUserId) {
        setTypingText("գրում է...");
      }
    });

    socket.on("stop_typing", (payload) => {
      const chatId = payload?.chatId || payload;
      if (chatId === selectedChatIdRef.current) {
        setTypingText("");
      }
    });

    socket.on("user_online", (payload) => {
      const uid = payload?.userId || payload?.id || payload;
      if (uid) {
        setOnlineIds((prev) => (prev.includes(uid) ? prev : [...prev, uid]));
      }
    });

    socket.on("user_offline", (payload) => {
      const uid = payload?.userId || payload?.id || payload;
      if (uid) {
        setOnlineIds((prev) => prev.filter((id) => id !== uid));
      }
    });

    // WebRTC Socket ազդանշաններ
    socket.on("call_user", (payload) => {
      const fromId = payload?.fromUserId || payload?.senderId || "";
      const fromName = payload?.fromName || "Օգտատեր";
      const offer = payload?.offer;
      if (!fromId || !offer) return;

      setCallPeerId(fromId);
      setCallPeerName(fromName);
      setIncomingOffer(offer);
      setCallState("incoming");
    });

    socket.on("accept_call", async (payload) => {
      const answer = payload?.answer;
      if (answer && peerConnRef.current) {
        try {
          await peerConnRef.current.setRemoteDescription(
            new RTCSessionDescription(answer)
          );
          await flushPendingCandidates(peerConnRef.current);
          setCallState("connected");
        } catch {
          cleanupCallMedia();
        }
      }
    });

    socket.on("ice_candidate", async (payload) => {
      const candidate = payload?.candidate;
      if (!candidate) return;
      const pc = peerConnRef.current;
      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // անտեսել հնացած candidate-ները
        }
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    });

    socket.on("end_call", () => {
      cleanupCallMedia();
    });

    return () => {
      cleanupCallMedia();
      socket.disconnect();
    };
  }, [token, currentUserId]);

  function emitTypingSignal() {
    const chatId = getId(selectedChat);
    if (!chatId || !socketRef.current) return;

    socketRef.current.emit("typing", { chatId });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("stop_typing", { chatId });
    }, 1200);
  }

  function handleTypingInput(value) {
    setNewMessage(value);
    emitTypingSignal();
  }

  function handleAddEmoji(emoji) {
    setNewMessage((prev) => `${prev}${emoji}`);
    emitTypingSignal();
    messageInputRef.current?.focus();
  }

  async function handleDeleteMessage(msg, scope = "both") {
    const msgId = getId(msg);
    const chatId = getId(msg?.chat) || getId(selectedChat);
    if (!msgId) return;

    try {
      setError("");
      setDeleteMenuMsgId(null);
      const res = await apiRequest(`/messages/${msgId}?scope=${scope}`, {
        method: "DELETE",
        token,
      });
      setMessages((prev) => prev.filter((m) => getId(m) !== msgId));
      if (chatId) {
        setChats((prev) =>
          prev.map((c) => {
            if (getId(c) !== chatId) return c;
            const latestId = getId(c.latestMessage);
            return latestId === msgId
              ? { ...c, latestMessage: res?.nextLatestMessage || null }
              : c;
          })
        );
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleVoiceRecord() {
    const chatId = getId(selectedChat);
    if (!chatId) return;

    if (isRecordingVoice) {
      setIsRecordingVoice(false);
      if (voiceTimerRef.current) {
        clearInterval(voiceTimerRef.current);
        voiceTimerRef.current = null;
      }
      mediaRecorderRef.current?.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Այս բրաուզերը ձայնագրություն չի աջակցում");
      return;
    }

    try {
      setError("");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      voiceStartTimeRef.current = Date.now();
      setVoiceSeconds(0);

      voiceTimerRef.current = setInterval(() => {
        setVoiceSeconds((prev) => prev + 1);
      }, 1000);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const duration = Math.max(
          1,
          Math.round((Date.now() - (voiceStartTimeRef.current || Date.now())) / 1000)
        );
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        audioChunksRef.current = [];

        if (!blob.size) return;

        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          if (typeof base64Audio !== "string") return;
          try {
            const data = await apiRequest("/messages", {
              method: "POST",
              token,
              body: {
                chatId,
                messageType: "audio",
                content: "🎤 Ձայնային հաղորդագրություն",
                audioData: base64Audio,
                audioDuration: duration,
              },
            });
            const created = data.message || data.data || data;
            setMessages((prev) => [...prev, created]);
            setChats((prev) =>
              prev.map((c) =>
                getId(c) === chatId
                  ? { ...c, latestMessage: created, updatedAt: new Date().toISOString() }
                  : c
              )
            );
          } catch (err) {
            setError(err.message);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
    } catch (err) {
      setError(err.message || "Խոսափողի թույլտվություն չի տրվել");
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    const chatId = getId(selectedChat);
    const content = newMessage.trim();
    if (!chatId || !content) return;

    try {
      setError("");
      const data = await apiRequest("/messages", {
        method: "POST",
        token,
        body: { chatId, content },
      });
      const created = data.message || data.data || data;
      setMessages((prev) => [...prev, created]);
      setChats((prev) =>
        prev.map((c) =>
          getId(c) === chatId
            ? { ...c, latestMessage: created, updatedAt: new Date().toISOString() }
            : c
        )
      );
      setNewMessage("");
      setShowEmojiPicker(false);
      socketRef.current?.emit("stop_typing", { chatId });
    } catch (err) {
      setError(err.message);
    }
  }

  async function openOrCreateChatWithUser(targetUser) {
    const cleanId = getId(targetUser);
    if (!cleanId) return;

    try {
      setError("");
      const existingChat = findExistingDirectChat(chats, cleanId);
      if (existingChat) {
        setSelectedChat(existingChat);
        setSearchQuery("");
        if (isMobile) setMobileView("chat");
        return;
      }

      const data = await apiRequest("/chats", {
        method: "POST",
        token,
        body: { userId: cleanId },
      });
      const createdChat = extractChatObject(data);
      const updatedList = await loadChats();
      const createdId = getId(createdChat);

      const matched =
        updatedList.find((c) => getId(c) === createdId) ||
        findExistingDirectChat(updatedList, cleanId) ||
        createdChat;

      if (matched) {
        setSelectedChat(matched);
      }
      setSearchQuery("");
      if (isMobile) setMobileView("chat");
    } catch (err) {
      setError(err.message);
    }
  }

  const localFilteredUsers = usersList.filter((u) => {
    const rawQ = searchQuery.trim();
    if (!rawQ) return true;
    const q = rawQ.toLowerCase();
    const qDigits = normalizeDigits(rawQ);

    const textLabel = `${u.username || ""} ${u.name || ""} ${u.email || ""}`.toLowerCase();
    const phoneDigits = normalizeDigits(u.phone || u.phoneNumber || "");

    const textMatch = textLabel.includes(q);
    const phoneMatch =
      qDigits.length >= 3 && phoneDigits.length >= 3 && phoneDigits.includes(qDigits);

    return textMatch || phoneMatch;
  });

  const activeOther = getOtherParticipant(selectedChat, currentUserId, usersList);
  const activeOtherId = getId(activeOther);
  const activeIsOnline =
    Boolean(activeOther?.isOnline) || onlineIds.includes(activeOtherId);
  const activeTitle = resolveChatTitle(selectedChat, currentUserId, usersList);
  const myDisplayName = user?.username || user?.name || user?.email || "Իմ հաշիվը";

  const showSidebar = !isMobile || mobileView === "list";
  const showMainChat = !isMobile || mobileView === "chat";

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100%",
        overflow: "hidden",
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        background: "#f4f6fb",
        color: "#0f172a",
      }}
    >
      <style>{chatEffectsCss}</style>

      {/* Տեսազանգի Overlay պատուհան */}
      {callState !== "idle" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            background: "rgba(15, 23, 42, 0.86)",
            backdropFilter: "blur(14px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: 24,
            color: "#ffffff",
          }}
        >
          <div style={{ textAlign: "center", marginTop: 10 }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>
              {callPeerName || "Տեսազանգ"}
            </div>
            <div style={{ fontSize: 13, color: "#cbd5e1", marginTop: 4 }}>
              {callState === "calling" && "Զանգահարում է..."}
              {callState === "incoming" && "Մուտքային տեսազանգ..."}
              {callState === "connected" && "Միացված է"}
            </div>
          </div>

          <div
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 720,
              aspectRatio: "16 / 10",
              borderRadius: 28,
              overflow: "hidden",
              background: "#1e293b",
              border: "1px solid rgba(255,255,255,0.14)",
              boxShadow: "0 25px 60px rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />

            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              style={{
                position: "absolute",
                right: 14,
                bottom: 14,
                width: isMobile ? 96 : 168,
                height: isMobile ? 128 : 112,
                objectFit: "cover",
                borderRadius: 16,
                border: "2px solid rgba(255,255,255,0.75)",
                boxShadow: "0 12px 28px rgba(0,0,0,0.4)",
                background: "#0f172a",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginBottom: 12,
            }}
          >
            {callState === "incoming" ? (
              <>
                <button
                  type="button"
                  onClick={acceptIncomingCall}
                  style={{
                    padding: "13px 22px",
                    borderRadius: 999,
                    border: "none",
                    background: "#22c55e",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Պատասխանել
                </button>
                <button
                  type="button"
                  onClick={rejectOrEndCall}
                  style={{
                    padding: "13px 22px",
                    borderRadius: 999,
                    border: "none",
                    background: "#ef4444",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Մերժել
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={toggleMic}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.22)",
                    background: micMuted
                      ? "rgba(239,68,68,0.25)"
                      : "rgba(255,255,255,0.12)",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  {micMuted ? "Միկ. անջատված" : "Միկրոֆոն"}
                </button>

                <button
                  type="button"
                  onClick={toggleCamera}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 999,
                    border: "1px solid rgba(255,255,255,0.22)",
                    background: camOff
                      ? "rgba(239,68,68,0.25)"
                      : "rgba(255,255,255,0.12)",
                    color: "#ffffff",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  {camOff ? "Տեսախցիկ անջ." : "Տեսախցիկ"}
                </button>

                <button
                  type="button"
                  onClick={rejectOrEndCall}
                  style={{
                    padding: "13px 22px",
                    borderRadius: 999,
                    border: "none",
                    background: "#ef4444",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Ավարտել
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showSidebar && (
        <aside
          style={{
            width: isMobile ? "100%" : 356,
            minWidth: isMobile ? "100%" : 310,
            background: "rgba(255, 255, 255, 0.92)",
            backdropFilter: "blur(14px)",
            borderRight: isMobile ? "none" : "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            height: "100%",
          }}
        >
          <div
            style={{
              padding: "16px 18px",
              borderBottom: "1px solid #f1f5f9",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 15,
                  background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #06b6d4 100%)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: 16,
                  flexShrink: 0,
                  boxShadow: "0 10px 22px -8px rgba(79, 70, 229, 0.5)",
                }}
              >
                {myDisplayName.slice(0, 1).toUpperCase()}
              </div>

              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 15.5,
                    letterSpacing: "-0.015em",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {myDisplayName}
                </div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12,
                    color: statusMsg === "Միացված է" ? "#15803d" : "#64748b",
                    marginTop: 2,
                    fontWeight: 600,
                  }}
                >
                  <span
                    className={statusMsg === "Միացված է" ? "vibe-online-dot" : ""}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: statusMsg === "Միացված է" ? "#22c55e" : "#94a3b8",
                    }}
                  />
                  {statusMsg || "Միանում է..."}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 7, flexShrink: 0 }}>
              {isMobile && selectedChat && (
                <button
                  type="button"
                  onClick={() => setMobileView("chat")}
                  style={{
                    padding: "7px 11px",
                    borderRadius: 10,
                    border: "1px solid #c7d2fe",
                    background: "#eef2ff",
                    color: "#4338ca",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Չաթ
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                style={{
                  padding: "7px 12px",
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  color: "#334155",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Դուրս գալ
              </button>
            </div>
          </div>

          <div style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Որոնել անունով, email-ով կամ համարով..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setFocusedInput("search")}
                onBlur={() => setFocusedInput("")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && localFilteredUsers.length > 0) {
                    e.preventDefault();
                    openOrCreateChatWithUser(localFilteredUsers[0]);
                  }
                }}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: searchQuery ? "10.5px 36px 10.5px 14px" : "10.5px 14px",
                  borderRadius: 13,
                  border:
                    focusedInput === "search"
                      ? "1.5px solid #6366f1"
                      : "1.5px solid #e2e8f0",
                  background: focusedInput === "search" ? "#ffffff" : "#f8fafc",
                  color: "#0f172a",
                  fontSize: 13.5,
                  outline: "none",
                  boxShadow:
                    focusedInput === "search"
                      ? "0 0 0 4px rgba(99, 102, 241, 0.14)"
                      : "none",
                  transition: "all 0.16s ease",
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Մաքրել որոնումը"
                  style={{
                    position: "absolute",
                    right: 8,
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    border: "none",
                    background: "#e2e8f0",
                    color: "#334155",
                    fontSize: 14,
                    lineHeight: 1,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  ×
                </button>
              )}
            </div>

            {usersEndpointAvailable && searchQuery.trim() && (
              <div
                className="vibe-dropdown-anim"
                style={{
                  marginTop: 8,
                  border: "1px solid #e2e8f0",
                  borderRadius: 14,
                  background: "rgba(255, 255, 255, 0.96)",
                  backdropFilter: "blur(12px)",
                  maxHeight: 196,
                  overflowY: "auto",
                  boxShadow: "0 18px 36px -10px rgba(15, 23, 42, 0.16)",
                }}
              >
                {localFilteredUsers.length === 0 ? (
                  <div style={{ padding: 13, fontSize: 13, color: "#64748b" }}>
                    Օգտատեր չգտնվեց
                  </div>
                ) : (
                  localFilteredUsers.map((u) => {
                    const uid = getId(u);
                    const primaryName = u.username || u.name || u.email;
                    const formattedPhone = formatDisplayPhone(
                      u.phone || u.phoneNumber || ""
                    );
                    const subInfo = formattedPhone || u.email || "";
                    const alreadyExists = Boolean(findExistingDirectChat(chats, uid));
                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => openOrCreateChatWithUser(u)}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          padding: "10px 12px",
                          border: "none",
                          borderBottom: "1px solid #f1f5f9",
                          background: "transparent",
                          color: "#0f172a",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: 13.5,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {primaryName}
                          </div>
                          {subInfo && subInfo !== primaryName && (
                            <div
                              style={{
                                fontSize: 12,
                                color: "#64748b",
                                marginTop: 1,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {subInfo}
                            </div>
                          )}
                        </div>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#4338ca",
                            background: "#eef2ff",
                            padding: "5px 10px",
                            borderRadius: 9,
                            flexShrink: 0,
                          }}
                        >
                          {alreadyExists ? "Բացել" : "Չաթ"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div
            style={{
              padding: "13px 18px 6px",
              fontSize: 11,
              fontWeight: 700,
              color: "#94a3b8",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
            }}
          >
            Զրույցներ
          </div>

          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "4px 10px 14px",
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            {chats.length === 0 ? (
              <div
                style={{
                  margin: "18px 6px",
                  padding: 18,
                  borderRadius: 16,
                  background: "#f8fafc",
                  border: "1px dashed #cbd5e1",
                  textAlign: "center",
                  color: "#64748b",
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                Դեռ զրույցներ չկան։ Օգտագործիր վերևի որոնումը՝ նոր չաթ սկսելու համար։
              </div>
            ) : (
              chats.map((chat) => {
                const cid = getId(chat);
                const isSelected = getId(selectedChat) === cid;
                const other = getOtherParticipant(chat, currentUserId, usersList);
                const otherId = getId(other);
                const isOnline =
                  Boolean(other?.isOnline) || onlineIds.includes(otherId);
                const title = resolveChatTitle(chat, currentUserId, usersList);
                const lastMsgText = chat?.latestMessage?.content || "";
                const initials = title.slice(0, 1).toUpperCase();

                return (
                  <button
                    key={cid}
                    type="button"
                    className="vibe-chat-item"
                    onClick={() => {
                      setSelectedChat(chat);
                      if (isMobile) setMobileView("chat");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "10px 12px",
                      borderRadius: 15,
                      border: isSelected
                        ? "1px solid #c7d2fe"
                        : "1px solid transparent",
                      background: isSelected
                        ? "linear-gradient(135deg, #eef2ff 0%, #eff6ff 100%)"
                        : "transparent",
                      color: "#0f172a",
                      cursor: "pointer",
                      textAlign: "left",
                      boxShadow: isSelected
                        ? "0 8px 20px -10px rgba(79, 70, 229, 0.25)"
                        : "none",
                    }}
                  >
                    <div style={{ position: "relative", flexShrink: 0 }}>
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 15,
                          background: isSelected
                            ? "linear-gradient(135deg, #f472b6 0%, #c084fc 100%)"
                            : "#e2e8f0",
                          color: isSelected ? "#ffffff" : "#334155",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: 16,
                          boxShadow: isSelected
                            ? "0 8px 18px -6px rgba(79, 70, 229, 0.45)"
                            : "none",
                        }}
                      >
                        {initials}
                      </div>
                      {isOnline && (
                        <span
                          className="vibe-online-dot"
                          style={{
                            position: "absolute",
                            bottom: -1,
                            right: -1,
                            width: 12,
                            height: 12,
                            borderRadius: "50%",
                            background: "#22c55e",
                            border: "2.5px solid #ffffff",
                          }}
                        />
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <strong
                          style={{
                            fontSize: 14.5,
                            fontWeight: 700,
                            color: isSelected ? "#1e1b4b" : "#0f172a",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {title}
                        </strong>
                        <span
                          style={{
                            fontSize: 11,
                            color: isSelected ? "#4f46e5" : "#94a3b8",
                            fontWeight: isSelected ? 600 : 400,
                            flexShrink: 0,
                          }}
                        >
                          {formatTime(
                            chat?.latestMessage?.createdAt || chat?.updatedAt
                          )}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          color: isSelected ? "#4338ca" : "#64748b",
                          marginTop: 2,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {lastMsgText || (isOnline ? "Online" : "Offline")}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      )}

      {showMainChat && (
        <main
          style={{
            position: "relative",
            flex: 1,
            width: isMobile ? "100%" : "auto",
            display: "flex",
            flexDirection: "column",
            height: "100%",
            background:
              "radial-gradient(circle at 85% 12%, rgba(199, 210, 254, 0.65) 0%, transparent 40%), radial-gradient(circle at 18% 88%, rgba(186, 230, 253, 0.65) 0%, transparent 44%), #f4f6fb",
          }}
        >
          {error && (
            <div
              style={{
                background: "#fef2f2",
                color: "#b91c1c",
                padding: "10px 18px",
                borderBottom: "1px solid #fecaca",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {!selectedChat ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 28,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: 66,
                  height: 66,
                  borderRadius: 21,
                  background: "rgba(255, 255, 255, 0.9)",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 16px 34px -12px rgba(79, 70, 229, 0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: 20,
                  color: "#4f46e5",
                  marginBottom: 14,
                }}
              >
                Vibe
              </div>
              <div style={{ fontWeight: 700, fontSize: 17, color: "#0f172a" }}>
                Ընտրիր զրույցը
              </div>
              <div
                style={{
                  color: "#64748b",
                  fontSize: 14,
                  maxWidth: 360,
                  lineHeight: 1.5,
                  marginTop: 6,
                }}
              >
                Ընտրիր զրույց ձախ ցանկից կամ որոնման դաշտում գրիր օգտատիրոջ անունը, email-ը կամ հեռախոսահամարը։
              </div>
            </div>
          ) : (
            <>
              <header
                style={{
                  padding: isMobile ? "12px 14px" : "14px 24px",
                  background: "rgba(255, 255, 255, 0.84)",
                  backdropFilter: "blur(16px)",
                  WebkitBackdropFilter: "blur(16px)",
                  borderBottom: "1px solid rgba(226, 232, 240, 0.85)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  {isMobile && (
                    <button
                      type="button"
                      onClick={() => setMobileView("list")}
                      style={{
                        padding: "7px 11px",
                        borderRadius: 11,
                        border: "1px solid #e2e8f0",
                        background: "#ffffff",
                        color: "#0f172a",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      ← Հետ
                    </button>
                  )}

                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 14,
                      background: "linear-gradient(135deg, #f472b6 0%, #c084fc 100%)",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: 16,
                      flexShrink: 0,
                      boxShadow: "0 8px 18px -6px rgba(79, 70, 229, 0.45)",
                    }}
                  >
                    {activeTitle.slice(0, 1).toUpperCase()}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 15.5,
                        letterSpacing: "-0.015em",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {activeTitle}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        marginTop: 1,
                        color: typingText
                          ? "#4f46e5"
                          : activeIsOnline
                          ? "#15803d"
                          : "#64748b",
                      }}
                    >
                      {typingText || (activeIsOnline ? "Online" : "Offline")}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startVideoCall}
                  title="Տեսազանգ"
                  style={{
                    padding: "8px 13px",
                    borderRadius: 12,
                    border: "1px solid #c7d2fe",
                    background: "linear-gradient(135deg, #eef2ff 0%, #eff6ff 100%)",
                    color: "#4338ca",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span>📹</span>
                  {!isMobile && <span>Տեսազանգ</span>}
                </button>
              </header>

              <div
                style={{
                  flex: 1,
                  ...chatWallpaperStyle,
                  overflowY: "auto",
                  padding: isMobile ? "16px 14px" : "22px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {messages.map((m, idx) => {
                  const senderId =
                    m?.sender?._id || m?.sender?.id || m?.sender || m?.senderId;
                  const isMine = senderId && senderId === currentUserId;
                  const timeLabel = formatTime(m?.createdAt);

                  return (
                    <div
                      key={getId(m) || idx}
                      className="vibe-msg-anim"
                      style={{
                        alignSelf: isMine ? "flex-end" : "flex-start",
                        maxWidth: isMobile ? "82%" : "64%",
                        background: isMine
                          ? "linear-gradient(135deg, #ec4899 0%, #a855f7 100%)"
                          : "#ffffff",
                        backdropFilter: isMine ? "none" : "blur(8px)",
                        color: isMine ? "#ffffff" : "#0f172a",
                        padding: "11px 16px",
                        borderRadius: isMine
                          ? "18px 18px 5px 18px"
                          : "18px 18px 18px 5px",
                        boxShadow: isMine
                          ? "0 12px 24px -10px rgba(219, 39, 119, 0.42)"
                          : "0 6px 16px -8px rgba(139, 92, 246, 0.14)",
                        border: isMine ? "none" : "1px solid rgba(226, 232, 240, 0.9)",
                      }}
                    >
                      <div
                        onClick={() => {
                          const mid = getId(m);
                          setDeleteMenuMsgId((prev) => (prev === mid ? null : mid));
                        }}
                        style={{
                          position: "relative",
                          fontSize: 14,
                          lineHeight: 1.5,
                          wordBreak: "break-word",
                          whiteSpace: "pre-wrap",
                          cursor: "pointer",
                        }}
                      >
                        {m.audioData ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <audio
                              controls
                              src={m.audioData}
                              onClick={(e) => e.stopPropagation()}
                              style={{ maxWidth: 230, height: 34 }}
                            />
                            {m.audioDuration ? (
                              <span style={{ fontSize: 11, opacity: 0.78 }}>
                                🎤 {m.audioDuration}վ
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          m.content || m.text || ""
                        )}
                        {deleteMenuMsgId === getId(m) && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              position: "absolute",
                              bottom: "calc(100% + 6px)",
                              right: isMine ? 0 : "auto",
                              left: isMine ? "auto" : 0,
                              zIndex: 30,
                              background: "#ffffff",
                              color: "#0f172a",
                              border: "1px solid rgba(15, 23, 42, 0.12)",
                              borderRadius: 10,
                              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.16)",
                              padding: 4,
                              minWidth: 165,
                              display: "flex",
                              flexDirection: "column",
                              gap: 2,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(m, "me")}
                              style={{
                                background: "transparent",
                                border: "none",
                                borderRadius: 7,
                                padding: "7px 10px",
                                textAlign: "left",
                                fontSize: 12,
                                color: "#0f172a",
                                cursor: "pointer",
                              }}
                            >
                              Ջնջել իմ մոտից
                            </button>
                            {isMine && (
                              <button
                                type="button"
                                onClick={() => handleDeleteMessage(m, "both")}
                                style={{
                                  background: "transparent",
                                  border: "none",
                                  borderRadius: 7,
                                  padding: "7px 10px",
                                  textAlign: "left",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  color: "#dc2626",
                                  cursor: "pointer",
                                }}
                              >
                                Ջնջել երկուսիս մոտ
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      {timeLabel && (
                        <div
                          style={{
                            fontSize: 11,
                            marginTop: 4,
                            textAlign: "right",
                            opacity: 0.78,
                          }}
                        >
                          {timeLabel}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {showEmojiPicker && (
                <div
                  className="vibe-emoji-panel"
                  style={{
                    position: "absolute",
                    bottom: 76,
                    left: isMobile ? 12 : 24,
                    zIndex: 20,
                    width: isMobile ? "calc(100% - 24px)" : 272,
                    padding: 12,
                    borderRadius: 18,
                    background: "rgba(255, 255, 255, 0.95)",
                    backdropFilter: "blur(16px)",
                    WebkitBackdropFilter: "blur(16px)",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 20px 44px -12px rgba(15, 23, 42, 0.22)",
                    display: "grid",
                    gridTemplateColumns: "repeat(6, 1fr)",
                    gap: 4,
                  }}
                >
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="vibe-emoji-btn"
                      onClick={() => handleAddEmoji(emoji)}
                      style={{
                        height: 36,
                        borderRadius: 10,
                        border: "none",
                        background: "transparent",
                        fontSize: 20,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleSendMessage}
                style={{
                  padding: isMobile ? "10px 12px" : "14px 24px",
                  background: "rgba(255, 255, 255, 0.86)",
                  backdropFilter: "blur(16px)",
                  WebkitBackdropFilter: "blur(16px)",
                  borderTop: "1px solid rgba(226, 232, 240, 0.85)",
                  display: "flex",
                  gap: 9,
                  alignItems: "center",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                  aria-label="Ընտրել էմոջի"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    border: showEmojiPicker
                      ? "1.5px solid #6366f1"
                      : "1.5px solid #e2e8f0",
                    background: showEmojiPicker ? "#eef2ff" : "#f8fafc",
                    fontSize: 19,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    transition: "all 0.15s ease",
                  }}
                >
                  😊
                </button>
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  disabled={!selectedChat}
                  title={isRecordingVoice ? "Կանգնեցնել և ուղարկել" : "Ձայնագրել"}
                  style={{
                    padding: "0 12px",
                    height: 40,
                    borderRadius: 999,
                    border: "1.5px solid #e2e8f0",
                    background: isRecordingVoice ? "#dc2626" : "#f8fafc",
                    color: isRecordingVoice ? "#ffffff" : "#0f172a",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: selectedChat ? "pointer" : "not-allowed",
                    flexShrink: 0,
                  }}
                >
                  {isRecordingVoice ? `⏹ Запись · ${voiceSeconds}վ` : "🎤 Запись"}
                </button>

                <input
                  ref={messageInputRef}
                  type="text"
                  placeholder="Գրիր հաղորդագրություն..."
                  value={newMessage}
                  onChange={(e) => handleTypingInput(e.target.value)}
                  onFocus={() => setFocusedInput("message")}
                  onBlur={() => setFocusedInput("")}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: "12px 17px",
                    borderRadius: 28,
                    border:
                      focusedInput === "message"
                        ? "1.5px solid #6366f1"
                        : "1.5px solid #e2e8f0",
                    background:
                      focusedInput === "message" ? "#ffffff" : "#f8fafc",
                    color: "#0f172a",
                    fontSize: 14,
                    outline: "none",
                    boxShadow:
                      focusedInput === "message"
                        ? "0 0 0 4px rgba(99, 102, 241, 0.14)"
                        : "none",
                    transition: "all 0.16s ease",
                  }}
                />
                <button
                  type="submit"
                  className="vibe-send-btn"
                  style={{
                    padding: isMobile ? "0 17px" : "0 24px",
                    height: 44,
                    borderRadius: 28,
                    border: "none",
                    background: "linear-gradient(135deg, #f472b6 0%, #c084fc 100%)",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                    flexShrink: 0,
                    boxShadow: "0 10px 22px -8px rgba(79, 70, 229, 0.52)",
                  }}
                >
                  Ուղարկել
                </button>
              </form>
            </>
          )}
        </main>
      )}
    </div>
  );
}
