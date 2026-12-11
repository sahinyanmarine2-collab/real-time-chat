import { useState } from "react";
import AuthPage from "./AuthPage";
import ChatPage from "./ChatPage";

export default function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem("token");
    const rawUser = localStorage.getItem("user");
    let user = null;
    try {
      user = rawUser ? JSON.parse(rawUser) : null;
    } catch {
      user = null;
    }
    return token ? { token, user } : null;
  });

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setAuth(null);
  }

  if (!auth?.token) {
    return <AuthPage onAuthSuccess={(data) => setAuth(data)} />;
  }

  return <ChatPage auth={auth} onLogout={handleLogout} />;
}
