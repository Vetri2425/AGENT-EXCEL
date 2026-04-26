import React, { useState, useRef, useCallback, useEffect } from "react";
import { getProviderManager } from "../../core/provider-manager";
import { getLLMClient } from "../../core/llm-client";
import { getExcelBridge } from "../../core/excel-bridge";
import { getConversationManager } from "../../core/conversation-manager";
import { buildMessages, buildCustomFunctionPrompt } from "../../core/prompt-builder";
import { parseResponse, hasFormula, extractFormula, ParsedAction } from "../../core/response-parser";
import { ProviderConfig } from "../../providers/provider-types";
import MessageBubble from "./MessageBubble";
import DataSourcePicker from "./DataSourcePicker";
import ResponseActions from "./ResponseActions";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: ParsedAction[];
  isStreaming?: boolean;
  error?: string;
}

export default function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [dataContext, setDataContext] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const convManager = getConversationManager();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    const provider = getProviderManager().getActive();
    if (!provider) {
      setMessages((prev) => [
        ...prev,
        { id: "err", role: "assistant", content: "No AI provider configured. Go to Settings to add one.", error: "No provider" },
      ]);
      return;
    }

    const userMsg: Message = { id: `u_${Date.now()}`, role: "user", content: input.trim() };
    const assistantId = `a_${Date.now()}`;
    const assistantMsg: Message = { id: assistantId, role: "assistant", content: "", isStreaming: true };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    convManager.addUserMessage(input.trim());
    setInput("");
    setIsLoading(true);

    try {
      let rangeData = undefined;
      if (dataContext) {
        try {
          rangeData = await getExcelBridge().getRangeValues(dataContext);
        } catch {
          // range may no longer be valid
        }
      }

      const chatMessages = buildMessages(input.trim(), rangeData, undefined, convManager.getRecentMessages(20));
      const client = getLLMClient();
      let fullContent = "";

      for await (const chunk of client.streamChat(provider, chatMessages)) {
        fullContent += chunk;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent } : m))
        );
      }

      const actions = parseResponse(fullContent);
      convManager.addAssistantMessage(fullContent);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: fullContent, actions, isStreaming: false } : m
        )
      );
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `Error: ${err.message}`, error: err.message, isStreaming: false }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, dataContext, convManager]);

  const handleCancel = useCallback(() => {
    getLLMClient().cancel();
    setIsLoading(false);
  }, []);

  const handleInsertToCell = useCallback(async (text: string) => {
    try {
      await getExcelBridge().writeToCell(text);
    } catch (err: any) {
      alert(`Failed to write to cell: ${err.message}`);
    }
  }, []);

  const handleInsertFormula = useCallback(async (formula: string) => {
    try {
      await getExcelBridge().addFormula("A1", formula);
    } catch (err: any) {
      alert(`Failed to insert formula: ${err.message}`);
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  return (
    <div className="chat-panel">
      <div className="messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">A25</div>
            <p>Select some data and ask me anything about your spreadsheet.</p>
            <div className="quick-actions">
              <button onClick={() => setInput("Analyze the selected data for patterns and anomalies")}>
                Analyze data
              </button>
              <button onClick={() => setInput("Generate a formula to calculate the sum of selected values")}>
                Generate formula
              </button>
              <button onClick={() => setInput("Clean and standardize the selected data")}>
                Clean data
              </button>
            </div>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id}>
            <MessageBubble message={msg} />
            {msg.role === "assistant" && !msg.isStreaming && msg.actions && (
              <ResponseActions
                actions={msg.actions}
                onInsertToCell={handleInsertToCell}
                onInsertFormula={handleInsertFormula}
              />
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <DataSourcePicker onSelect={setDataContext} selected={dataContext} />
        <div className="input-row">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Agent_25..."
            disabled={isLoading}
            rows={2}
          />
          {isLoading ? (
            <button className="btn-stop" onClick={handleCancel}>Stop</button>
          ) : (
            <button className="btn-send" onClick={handleSend} disabled={!input.trim()}>
              Send
            </button>
          )}
        </div>
        {dataContext && (
          <div className="data-context-badge">
            Data: {dataContext}
            <button className="btn-clear" onClick={() => setDataContext(null)}>x</button>
          </div>
        )}
      </div>
    </div>
  );
}