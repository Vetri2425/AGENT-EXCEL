import React, { useState, useCallback } from "react";
import ChatPanel from "./components/ChatPanel";
import SettingsPanel from "./components/SettingsPanel";

type Tab = "chat" | "settings";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("chat");

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">Agent_25</div>
        <nav className="tab-bar">
          <button
            className={`tab ${activeTab === "chat" ? "active" : ""}`}
            onClick={() => setActiveTab("chat")}
          >
            Chat
          </button>
          <button
            className={`tab ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            Settings
          </button>
        </nav>
      </header>
      <main className="app-body">
        {activeTab === "chat" && <ChatPanel />}
        {activeTab === "settings" && <SettingsPanel onBack={() => setActiveTab("chat")} />}
      </main>
    </div>
  );
}