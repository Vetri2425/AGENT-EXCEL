import { ProviderConfig, ChatMessage, ModelInfo } from "../providers/provider-types";
import { getProviderManager } from "./provider-manager";

export class LLMClient {
  private abortController: AbortController | null = null;

  async chat(config: ProviderConfig, messages: ChatMessage[]): Promise<string> {
    const apiKey = await getProviderManager().getDecryptedApiKey(config.id);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const body = {
      model: config.defaultModel,
      messages,
      stream: false,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
    };

    const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText);
      throw new Error(`API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content ?? "";
  }

  async *streamChat(config: ProviderConfig, messages: ChatMessage[]): AsyncGenerator<string, void, unknown> {
    const apiKey = await getProviderManager().getDecryptedApiKey(config.id);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const body = {
      model: config.defaultModel,
      messages,
      stream: true,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
    };

    this.abortController = new AbortController();

    const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: this.abortController.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText);
      throw new Error(`API error ${response.status}: ${errText}`);
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;
          const data = trimmed.slice(6);
          if (data === "[DONE]") return;

          try {
            const json = JSON.parse(data);
            const content = json.choices?.[0]?.delta?.content;
            if (content) yield content;
          } catch {
            // skip malformed chunks
          }
        }
      }
    } finally {
      reader.releaseLock();
      this.abortController = null;
    }
  }

  cancel(): void {
    this.abortController?.abort();
    this.abortController = null;
  }

  async listModels(config: ProviderConfig): Promise<ModelInfo[]> {
    const apiKey = await getProviderManager().getDecryptedApiKey(config.id);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

    const isOllama = config.type === "ollama-local" || config.type === "ollama-cloud";
    const url = isOllama ? `${config.baseUrl}/api/tags` : `${config.baseUrl}/models`;

    try {
      const response = await fetch(url, { method: "GET", headers, signal: AbortSignal.timeout(10000) });
      if (!response.ok) return [];

      const data = await response.json();
      if (isOllama) {
        return (data.models ?? []).map((m: any) => ({
          id: m.name,
          name: m.name,
          size: m.size,
          family: m.details?.family,
        }));
      }
      return (data.data ?? []).map((m: any) => ({
        id: m.id,
        name: m.id,
      }));
    } catch {
      return [];
    }
  }
}

let instance: LLMClient | null = null;

export function getLLMClient(): LLMClient {
  if (!instance) instance = new LLMClient();
  return instance;
}