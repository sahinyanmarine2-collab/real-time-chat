import { useState } from "react";
import { apiRequest } from "./api";

const authKeyframes = `
@keyframes floatOrbA {
  0%, 100% { transform: translate3d(0px, 0px, 0px) scale(1); }
  50% { transform: translate3d(28px, -24px, 40px) scale(1.08); }
}
@keyframes floatOrbB {
  0%, 100% { transform: translate3d(0px, 0px, 0px) scale(1); }
  50% { transform: translate3d(-24px, 22px, 30px) scale(1.06); }
}
@keyframes cardEnter3D {
  0% { opacity: 0; transform: translate3d(0, 26px, -40px) rotateX(6deg); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) rotateX(0deg); }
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
          ? { email: email.trim(), password }
          : {
              username: cleanName,
              name: cleanName,
              email: email.trim(),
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
    borderRadius: 15,
    border:
      focusedField === fieldName
        ? "1.5px solid #6366f1"
        : "1.5px solid rgba(148, 163, 184, 0.35)",
    background:
      focusedField === fieldName
        ? "#ffffff"
        : "rgba(248, 250, 252, 0.85)",
    color: "#0f172a",
    fontSize: 14.5,
    outline: "none",
    boxShadow:
      focusedField === fieldName
        ? "0 0 0 4px rgba(99, 102, 241, 0.18), inset 0 1px 2px rgba(15, 23, 42, 0.06)"
        : "inset 0 2px 6px rgba(15, 23, 42, 0.08), 0 1px 0 rgba(255, 255, 255, 0.85)",
  });

  const titleText = mode === "login" ? "Login · 3D Chat" : "Ստեղծել հաշիվ";
  const subtitleText =
    mode === "login"
      ? "Մուտք գործիր քո հաշիվ՝ ակնթարթային նամակների և ձայնային զրույցների համար"
      : "Գրանցվիր անունով, email-ով կամ հեռախոսահամարով";

  return (
    <div
      className="scene-3d"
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
        background:
          "radial-gradient(circle at 15% 15%, #312e81 0%, #0f172a 48%, #070b14 100%)",
      }}
    >
      <style>{authKeyframes}</style>

      {/* 3D ծավալային լուսային գնդեր */}
      <div
        style={{
          position: "absolute",
          top: -90,
          left: -70,
          width: 340,
          height: 340,
          borderRadius: "50%",
          background:
            "radial-gradient(circle at 30% 30%, rgba(129, 140, 248, 0.55), rgba(79, 70, 229, 0.12) 65%, transparent 75%)",
          boxShadow: "0 0 90px rgba(99, 102, 241, 0.25)",
          animation: "floatOrbA 10s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -110,
          right: -80,
          width: 380,
          height: 380,
          borderRadius: "50%",
          background:
            "radial-gradient(circle at 35% 35%, rgba(56, 189, 248, 0.45), rgba(14, 165, 233, 0.1) 65%, transparent 75%)",
          boxShadow: "0 0 100px rgba(56, 189, 248, 0.2)",
          animation: "floatOrbB 12s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />

      {/* 3D ռելիեֆային քարտ */}
      <div
        className="card-3d"
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          maxWidth: 440,
          borderRadius: 28,
          padding: "32px 28px",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          animation: "cardEnter3D 0.45s cubic-bezier(0.22, 1, 0.36, 1) both",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 12px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #4f46e5, #0ea5e9)",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.04em",
            boxShadow: "0 8px 18px -6px rgba(79, 70, 229, 0.6)",
            marginBottom: 14,
          }}
        >
          <span>✦ 3D SPATIAL MESSENGER</span>
        </div>

        <h1
          style={{
            margin: "0 0 6px",
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            color: "#0f172a",
          }}
        >
          {titleText}
        </h1>
        <p
          style={{
            margin: "0 0 22px",
            fontSize: 13.5,
            color: "#475569",
            lineHeight: 1.5,
          }}
        >
          {subtitleText}
        </p>

        {/* Login / Register 3D Switch */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            padding: 5,
            borderRadius: 16,
            background: "rgba(226, 232, 240, 0.72)",
            boxShadow: "inset 0 2px 5px rgba(15, 23, 42, 0.1)",
            marginBottom: 20,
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
              borderRadius: 12,
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 13.5,
              background:
                mode === "login"
                  ? "linear-gradient(145deg, #ffffff, #f8fafc)"
                  : "transparent",
              color: mode === "login" ? "#3730a3" : "#475569",
              boxShadow:
                mode === "login"
                  ? "0 6px 14px -4px rgba(15, 23, 42, 0.2), 0 1px 0 #ffffff"
                  : "none",
              transition: "all 0.18s ease",
            }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 13.5,
              background:
                mode === "register"
                  ? "linear-gradient(145deg, #ffffff, #f8fafc)"
                  : "transparent",
              color: mode === "register" ? "#3730a3" : "#475569",
              boxShadow:
                mode === "register"
                  ? "0 6px 14px -4px rgba(15, 23, 42, 0.2), 0 1px 0 #ffffff"
                  : "none",
              transition: "all 0.18s ease",
            }}
          >
            Գրանցվել
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 13 }}>
          {mode === "register" && (
            <>
              <input
                type="text"
                placeholder="Անուն կամ օգտանուն"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField("")}
                required
                className="input-3d"
                style={getInputStyle("name")}
              />
              <input
                type="tel"
                placeholder="Հեռախոսահամար (ըստ ցանկության)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onFocus={() => setFocusedField("phone")}
                onBlur={() => setFocusedField("")}
                className="input-3d"
                style={getInputStyle("phone")}
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email հասցե"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={() => setFocusedField("email")}
            onBlur={() => setFocusedField("")}
            required
            className="input-3d"
            style={getInputStyle("email")}
          />

          <input
            type="password"
            placeholder="Գաղտնաբառ"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setFocusedField("password")}
            onBlur={() => setFocusedField("")}
            required
            className="input-3d"
            style={getInputStyle("password")}
          />

          {error && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                background: "rgba(239, 68, 68, 0.12)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                color: "#b91c1c",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-3d"
            style={{
              marginTop: 6,
              width: "100%",
              padding: "14px 18px",
              borderRadius: 16,
              border: "none",
              background:
                "linear-gradient(135deg, #4f46e5 0%, #6366f1 55%, #0ea5e9 100%)",
              color: "#ffffff",
              fontSize: 15,
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.75 : 1,
            }}
          >
            {loading
              ? "Մուտք..."
              : mode === "login"
              ? "Մուտք գործել (Login)"
              : "Ստեղծել հաշիվ"}
          </button>
        </form>
      </div>
    </div>
  );
}
