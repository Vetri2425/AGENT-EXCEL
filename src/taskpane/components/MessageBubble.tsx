import React from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  error?: string;
}

interface Props {
  message: Message;
}

export default function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";
  const className = `message ${isUser ? "user" : "assistant"}${message.error ? " error" : ""}`;

  return (
    <div className={className}>
      <div className="message-label">{isUser ? "You" : "Agent_25"}</div>
      <div className="message-content">
        {message.isStreaming && !message.content ? (
          <span className="typing-indicator">
            <span></span><span></span><span></span>
          </span>
        ) : (
          <pre className="message-text">{message.content}</pre>
        )}
      </div>
    </div>
  );
}