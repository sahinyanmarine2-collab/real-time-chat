import { useState } from "react";
import { apiRequest } from "./api";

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
        ? "1.5px solid #a855f7"
        : "1.5px solid rgba(236, 72, 153, 0.22)",
    background: focusedField === fieldName ? "#ffffff" : "rgba(255, 255, 255, 0.82)",
    color: "#1e1b4b",
    fontSize: 14.5,
    outline: "none",
    boxShadow:
      focusedField === fieldName
        ? "0 0 0 4px rgba(168, 85, 247, 0.16)"
        : "0 4px 14px -8px rgba(139, 92, 246, 0.18)",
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
        background:
          "linear-gradient(135deg, #fdf2f8 0%, #ffffff 48%, #f3e8ff 100%)",
      }}
    >
      {/* Նուրբ բաց վարդագույն և մանուշակագույն լուսային շողեր */}
      <div
        style={{
          position: "absolute",
          top: -90,
          left: -70,
          width: 320,
          height: 320,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(244, 114, 182, 0.28), transparent 72%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -100,
          right: -70,
          width: 350,
          height: 350,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(167, 139, 250, 0.28), transparent 72%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          maxWidth: 430,
          borderRadius: 28,
          padding: "32px 28px",
          background: "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: "1px solid rgba(236, 72, 153, 0.2)",
          boxShadow:
            "0 24px 60px -18px rgba(139, 92, 246, 0.24), 0 8px 20px -8px rgba(236, 72, 153, 0.14)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 12px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #fce7f3, #ede9fe)",
            color: "#7e22ce",
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 14,
          }}
        >
          <span>♡ Pastel Chat</span>
        </div>

        <h1
          style={{
            margin: "0 0 6px",
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: "-0.025em",
            color: "#1e1b4b",
          }}
        >
          {titleText}
        </h1>
        <p
          style={{
            margin: "0 0 22px",
            fontSize: 13.5,
            color: "#64748b",
            lineHeight: 1.5,
          }}
        >
          {subtitleText}
        </p>

        {/* Login / Register Switch */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            padding: 5,
            borderRadius: 16,
            background: "#fdf2f8",
            border: "1px solid rgba(236, 72, 153, 0.16)",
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
              background: mode === "login" ? "#ffffff" : "transparent",
              color: mode === "login" ? "#9d174d" : "#64748b",
              boxShadow:
                mode === "login"
                  ? "0 6px 16px -6px rgba(236, 72, 153, 0.28)"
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
              background: mode === "register" ? "#ffffff" : "transparent",
              color: mode === "register" ? "#6d28d9" : "#64748b",
              boxShadow:
                mode === "register"
                  ? "0 6px 16px -6px rgba(139, 92, 246, 0.28)"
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
                style={getInputStyle("name")}
              />
              <input
                type="tel"
                placeholder="Հեռախոսահամար (ըստ ցանկության)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onFocus={() => setFocusedField("phone")}
                onBlur={() => setFocusedField("")}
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
            style={getInputStyle("password")}
          />

          {error && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                background: "#fff1f2",
                border: "1px solid #fecdd3",
                color: "#be123c",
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
            className="pro-btn-grad"
            style={{
              marginTop: 6,
              width: "100%",
              padding: "14px 18px",
              borderRadius: 16,
              border: "none",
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
              ? "Մուտք գործել"
              : "Ստեղծել հաշիվ"}
          </button>
        </form>
      </div>
    </div>
  );
}
