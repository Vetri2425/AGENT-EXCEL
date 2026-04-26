import React, { useState } from "react";
import { ProviderConfig, ProviderType, PRECONFIGURED_PROVIDERS } from "../../providers/provider-types";
import { validateBaseUrl } from "../../providers/openai-compat";
import ModelSelector from "./ModelSelector";

interface Props {
  provider?: ProviderConfig;
  onSave: (config: Omit<ProviderConfig, "id">) => void;
  onCancel: () => void;
}

export default function ProviderSelector({ provider, onSave, onCancel }: Props) {
  const isEdit = !!provider;
  const [name, setName] = useState(provider?.name ?? "");
  const [type, setType] = useState<ProviderType>(provider?.type ?? "ollama-cloud");
  const [baseUrl, setBaseUrl] = useState(provider?.baseUrl ?? "");
  const [apiKey, setApiKey] = useState("");
  const [defaultModel, setDefaultModel] = useState(provider?.defaultModel ?? "");
  const [temperature, setTemperature] = useState(provider?.temperature ?? 0.7);
  const [maxTokens, setMaxTokens] = useState(provider?.maxTokens ?? 4096);
  const [models, setModels] = useState<string[]>(provider?.models ?? []);
  const [urlError, setUrlError] = useState<string | null>(null);

  const handlePreset = (preset: Omit<ProviderConfig, "id">) => {
    setName(preset.name);
    setType(preset.type);
    setBaseUrl(preset.baseUrl);
    setDefaultModel(preset.defaultModel);
    setModels(preset.models);
  };

  const handleSubmit = () => {
    const validation = validateBaseUrl(baseUrl);
    if (!validation.valid) {
      setUrlError(validation.error!);
      return;
    }
    setUrlError(null);
    onSave({
      name: name || "Custom Provider",
      type,
      baseUrl: baseUrl.replace(/\/+$/, ""),
      apiKey: apiKey || undefined,
      defaultModel,
      models,
      isDefault: false,
      maxTokens,
      temperature,
    });
  };

  return (
    <div className="provider-selector">
      <h3>{isEdit ? "Edit Provider" : "Add Provider"}</h3>

      {!isEdit && (
        <div className="presets">
          <label>Quick Setup</label>
          <div className="preset-buttons">
            {PRECONFIGURED_PROVIDERS.map((p) => (
              <button key={p.name} className="btn-preset" onClick={() => handlePreset(p)}>
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="form-group">
        <label>Provider Type</label>
        <select value={type} onChange={(e) => setType(e.target.value as ProviderType)}>
          <option value="ollama-local">Ollama (Local)</option>
          <option value="ollama-cloud">Ollama (Cloud)</option>
          <option value="openai-compat">OpenAI-Compatible</option>
        </select>
      </div>

      <div className="form-group">
        <label>Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="form-group">
        <label>Base URL</label>
        <input
          type="text"
          value={baseUrl}
          onChange={(e) => { setBaseUrl(e.target.value); setUrlError(null); }}
          placeholder={type === "ollama-local" ? "http://localhost:11434" : "https://api.example.com/v1"}
        />
        {urlError && <span className="field-error">{urlError}</span>}
      </div>

      {type !== "ollama-local" && (
        <div className="form-group">
          <label>API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={isEdit ? "(unchanged)" : "sk-... or your key"}
          />
        </div>
      )}

      <div className="form-group">
        <label>Model</label>
        {models.length > 0 ? (
          <ModelSelector models={models} selected={defaultModel} onSelect={setDefaultModel} />
        ) : (
          <input
            type="text"
            value={defaultModel}
            onChange={(e) => setDefaultModel(e.target.value)}
            placeholder="e.g. llama3.2"
          />
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Temperature</label>
          <input type="number" min={0} max={2} step={0.1} value={temperature} onChange={(e) => setTemperature(parseFloat(e.target.value))} />
        </div>
        <div className="form-group">
          <label>Max Tokens</label>
          <input type="number" min={256} max={32768} step={256} value={maxTokens} onChange={(e) => setMaxTokens(parseInt(e.target.value))} />
        </div>
      </div>

      <div className="form-actions">
        <button className="btn-primary" onClick={handleSubmit}>
          {isEdit ? "Save Changes" : "Add Provider"}
        </button>
        <button className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}