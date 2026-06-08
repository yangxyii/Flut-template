import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

type RuntimeConfig = {
  services?: Record<string, { base_url?: string; baseUrl?: string }>;
};

function readBaseUrl(runtime: RuntimeConfig | null, key: string) {
  const service = runtime?.services?.[key];
  return service?.base_url ?? service?.baseUrl ?? "not configured";
}

function App() {
  const [runtime, setRuntime] = useState<RuntimeConfig | null>(null);

  useEffect(() => {
    fetch("/runtime-config.json")
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => setRuntime(body))
      .catch(() => setRuntime(null));
  }, []);

  return (
    <main className="app-shell">
      <section className="phone">
        <header className="topbar">
          <div className="brand-dot">F</div>
          <strong>IOTEK Vision</strong>
        </header>
        <section className="hero">
          <div className="bot-icon">▣</div>
          <h1>Welcome to your generated app</h1>
          <p>Claude Code can edit this Web/React template directly in the sandbox folder.</p>
        </section>
        <section className="runtime-card">
          <span>Identity API</span>
          <code>{readBaseUrl(runtime, "identity")}</code>
          <span>Live WebRTC</span>
          <code>{readBaseUrl(runtime, "live_webrtc")}</code>
        </section>
        <nav className="bottom-nav">
          <button>Home</button>
          <button>Cameras</button>
          <button>Settings</button>
        </nav>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
