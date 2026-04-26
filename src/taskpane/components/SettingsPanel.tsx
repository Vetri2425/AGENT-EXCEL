import React, { useState, useEffect, useCallback } from "react";
import { getProviderManager } from "../../core/provider-manager";
import { ProviderConfig, ProviderType } from "../../providers/provider-types";
import { validateBaseUrl } from "../../providers/openai-compat";
import ProviderSelector from "./ProviderSelector";
import ModelSelector from "./ModelSelector";
import ConnectionStatus from "./ConnectionStatus";

interface Props {
  onBack: () => void;
}

type ConnectionTest = { status: "idle" | "testing" | "ok" | "error"; models?: string[]; error?: string };

export default function SettingsPanel({ onBack }: Props) {
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editingProvider, setEditingProvider] = useState<ProviderConfig | null>(null);
  const [connectionTest, setConnectionTest] = useState<ConnectionTest>({ status: "idle" });
  const [showAdd, setShowAdd] = useState(false);

  const refresh = useCallback(() => {
    const mgr = getProviderManager();
    setProviders(mgr.getAll());
    setActiveId(mgr.getActive()?.id ?? null);
  }, []);

  useEffect(() => {
    refresh();
    return getProviderManager().onChange(refresh);
  }, [refresh]);

  const handleSetActive = useCallback((id: string) => {
    getProviderManager().setActive(id);
    refresh();
  }, [refresh]);

  const handleTest = useCallback(async (config: ProviderConfig) => {
    setConnectionTest({ status: "testing" });
    const apiKey = await getProviderManager().getDecryptedApiKey(config.id);
    const result = await getProviderManager().testConnection({
      ...config,
      apiKey,
    });
    if (result.ok) {
      setConnectionTest({ status: "ok", models: result.models });
      if (result.models && result.models.length > 0) {
        await getProviderManager().update(config.id, {
          models: result.models,
          defaultModel: result.models.includes(config.defaultModel) ? config.defaultModel : result.models[0],
        });
        refresh();
      }
    } else {
      setConnectionTest({ status: "error", error: result.error });
    }
  }, [refresh]);

  const handleAutoDetect = useCallback(async () => {
    const detected = await getProviderManager().autoDetectOllama();
    if (detected) {
      await getProviderManager().add(detected);
      refresh();
      setConnectionTest({ status: "ok", models: detected.models });
    } else {
      setConnectionTest({ status: "error", error: "Ollama not detected on localhost:11434. Make sure Ollama is running and CORS is configured (OLLAMA_ORIGINS)." });
    }
  }, [refresh]);

  const handleDelete = useCallback(async (id: string) => {
    await getProviderManager().remove(id);
    refresh();
  }, [refresh]);

  return (
    <div className="settings-panel">
      <div className="settings-header">
        <button onClick={onBack} className="btn-back">Back</button>
        <h2>AI Providers</h2>
      </div>

      <div className="provider-list">
        {providers.map((p) => (
          <div key={p.id} className={`provider-card ${p.id === activeId ? "active" : ""}`}>
            <div className="provider-info">
              <span className="provider-name">{p.name}</span>
              <span className="provider-type">{p.type}</span>
              <span className="provider-model">Model: {p.defaultModel}</span>
            </div>
            <div className="provider-actions">
              {p.id !== activeId && (
                <button onClick={() => handleSetActive(p.id)} className="btn-sm">Set Active</button>
              )}
              <button onClick={() => setEditingProvider(p)} className="btn-sm">Edit</button>
              <button onClick={() => handleTest(p)} className="btn-sm">Test</button>
              {providers.length > 1 && (
                <button onClick={() => handleDelete(p.id)} className="btn-sm btn-danger">Delete</button>
              )}
            </div>
            {editingProvider?.id === p.id && (
              <ProviderSelector
                provider={p}
                onSave={async (updated) => {
                  await getProviderManager().update(p.id, updated);
                  setEditingProvider(null);
                  refresh();
                }}
                onCancel={() => setEditingProvider(null)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="settings-actions">
        <button onClick={handleAutoDetect} className="btn-primary">Auto-detect Ollama</button>
        <button onClick={() => setShowAdd(true)} className="btn-primary">Add Provider</button>
      </div>

      {showAdd && (
        <ProviderSelector
          onSave={async (config) => {
            await getProviderManager().add(config);
            setShowAdd(false);
            refresh();
          }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      <ConnectionStatus test={connectionTest} />
    </div>
  );
}