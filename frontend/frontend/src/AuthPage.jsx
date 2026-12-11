import { useState } from "react";
import { apiRequest } from "./api";

const authKeyframes = `
@keyframes vibeCardIn {
  0% { opacity: 0; transform: translateY(18px) scale(0.985); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes vibeFloatBlob {
  0%, 100% { transform: translate(0px, 0px) scale(1); }
  50% { transform: translate(14px, -16px) scale(1.06); }
}
.vibe-btn-primary {
  transition: transform 0.16s ease, box-shadow 0.2s ease, filter 0.2s ease;
}
.vibe-btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 18px 34px -8px rgba(79, 70, 229, 0.58) !important;
  filter: brightness(1.04);
}
.vibe-btn-primary:active:not(:disabled) {
  transform: translateY(1px) scale(0.99);
}
`;

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [focusedField, setFocusedField] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const cleanName = name.trim();
      const cleanPhone = phone.trim();
      const payload =
        mode === "login"
          ? { email, password }
          : {
              username: cleanName,
              name: cleanName,
              email,
              phone: cleanPhone,
              phoneNumber: cleanPhone,
              password,
            };

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: payload,
      });

      const token = data.token || data.data?.token;
      const user = data.user || data.data?.user || data.data || data;

      if (!token) {
        throw new Error("Token չի վերադարձվել սերվերից");
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      onAuthSuccess({ token, user });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const getInputStyle = (fieldName) => ({
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 16px",
    borderRadius: 14,
    border:
      focusedField === fieldName
        ? "1.5px solid #6366f1"
        : "1.5px solid #e2e8f0",
    background: focusedField === fieldName ? "#ffffff" : "rgba(248, 250, 252, 0.88)",
    color: "#0f172a",
    fontSize: 14.5,
    outline: "none",
    boxShadow:
      focusedField === fieldName
        ? "0 0 0 4px rgba(99, 102, 241, 0.16)"
        : "none",
    transition: "all 0.18s ease",
  });

  const titleText = mode === "login" ? "Բարի վերադարձ" : "Ստեղծել հաշիվ";
  const subtitleText =
    mode === "login"
      ? "Մուտք գործիր քո հաշիվ՝ շարունակելու զրույցները"
      : "Գրանցվիր անունով, email-ով կամ հեռախոսահամարով";

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        width: "100%",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        overflow: "hidden",
        fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
        background:
          "linear-gradient(145deg, #eef2ff 0%, #f8fafc 48%, #e0f2fe 100%)",
      }}
    >
      <style>{authKeyframes}</style>

      {/* Լողացող լուսային գնդեր */}
      <div
        style={{
          position: "absolute",
          top: -80,
          left: -60,
          width: 280,
          height: 280,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(99,102,241,0.28) 0%, transparent 70%)",
          filter: "blur(12px)",
          animation: "vibeFloatBlob 9s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -90,
          right: -70,
          width: 320,
          height: 320,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.24) 0%, transparent 70%)",
          filter: "blur(14px)",
          animation: "vibeFloatBlob 11s ease-in-out infinite reverse",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          maxWidth: 432,
          background: "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          borderRadius: 26,
          padding: "34px 28px",
          border: "1px solid rgba(255, 255, 255, 0.9)",
          boxShadow:
            "0 28px 68px -18px rgba(30, 27, 75, 0.2), inset 0 1px 0 rgba(255,255,255,0.85)",
          color: "#0f172a",
          animation: "vibeCardIn 0.42s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            style={{
              width: 58,
              height: 58,
              margin: "0 auto 14px",
              borderRadius: 19,
              background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #06b6d4 100%)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              boxShadow: "0 16px 32px -8px rgba(79, 70, 229, 0.52)",
            }}
          >
            Vibe
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: 26,
              lineHeight: 1.25,
              fontWeight: 800,
              letterSpacing: "-0.025em",
              color: "#0f172a",
            }}
          >
            {titleText}
          </h1>

          <p
            style={{
              margin: "8px 0 0",
              fontSize: 14,
              lineHeight: 1.5,
              color: "#64748b",
            }}
          >
            {subtitleText}
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            background: "#eef2ff",
            padding: 5,
            borderRadius: 15,
            marginBottom: 22,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            style={{
              padding: "10px 12px",
              borderRadius: 11,
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 14,
              background: mode === "login" ? "#ffffff" : "transparent",
              color: mode === "login" ? "#1e1b4b" : "#64748b",
              boxShadow:
                mode === "login"
                  ? "0 6px 16px rgba(79, 70, 229, 0.12)"
                  : "none",
              transition: "all 0.2s ease",
            }}
          >
            Մուտք
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            style={{
              padding: "10px 12px",
              borderRadius: 11,
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 14,
              background: mode === "register" ? "#ffffff" : "transparent",
              color: mode === "register" ? "#1e1b4b" : "#64748b",
              boxShadow:
                mode === "register"
                  ? "0 6px 16px rgba(79, 70, 229, 0.12)"
                  : "none",
              transition: "all 0.2s ease",
            }}
          >
            Գրանցում
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 13 }}
        >
          {mode === "register" && (
            <input
              type="text"
              placeholder="Անուն կամ Username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onFocus={() => setFocusedField("name")}
              onBlur={() => setFocusedField("")}
              required
              style={getInputStyle("name")}
            />
          )}

          <input
            type="email"
            placeholder="Email հասցե"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={() => setFocusedField("email")}
            onBlur={() => setFocusedField("")}
            required
            style={getInputStyle("email")}
          />

          {mode === "register" && (
            <input
              type="tel"
              placeholder="Հեռախոսահամար (օր.՝ +374 33 200950)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onFocus={() => setFocusedField("phone")}
              onBlur={() => setFocusedField("")}
              style={getInputStyle("phone")}
            />
          )}

          <input
            type="password"
            placeholder="Գաղտնաբառ"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setFocusedField("password")}
            onBlur={() => setFocusedField("")}
            required
            style={getInputStyle("password")}
          />

          <button
            type="submit"
            disabled={loading}
            className="vibe-btn-primary"
            style={{
              marginTop: 6,
              padding: "13.5px 18px",
              borderRadius: 14,
              border: "none",
              background: "linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)",
              color: "#ffffff",
              fontSize: 15,
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 14px 28px -8px rgba(79, 70, 229, 0.48)",
              opacity: loading ? 0.75 : 1,
            }}
          >
            {loading
              ? "Կատարվում է..."
              : mode === "login"
              ? "Մուտք գործել"
              : "Ստեղծել հաշիվ"}
          </button>

        <div
          style={{
            width: "100%",
            marginTop: "18px",
            paddingTop: "10px",
            borderTop: "1px solid rgba(15, 23, 42, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            fontSize: "11.5px",
            color: "#64748b",
            letterSpacing: "0.2px",
          }}
        >
          <span>Marine Sahinyan</span>
          <span>·</span>
          <a
            href="https://www.instagram.com/marinasahinyan1/"
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#4f46e5",
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            @marinasahinyan1
          </a>
        </div>
        </form>

        {error && (
          <div
            style={{
              color: "#b91c1c",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              padding: "11px 14px",
              borderRadius: 12,
              fontSize: 13,
              lineHeight: 1.45,
              marginTop: 15,
              animation: "vibeCardIn 0.25s ease",
            }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
