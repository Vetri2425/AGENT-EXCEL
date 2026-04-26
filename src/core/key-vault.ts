const STORAGE_KEY = "agent25_keys";
const SALT = new TextEncoder().encode("agent-25-key-vault-salt");

async function deriveKey(): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    SALT,
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: SALT, iterations: 100000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptValue(plaintext: string): Promise<string> {
  if (!plaintext) return "";
  const key = await deriveKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );
  const combined = new Uint8Array(iv.length + new Uint8Array(ciphertext).length);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return btoa(String.fromCharCode(...combined));
}

export async function decryptValue(ciphertext: string): Promise<string> {
  if (!ciphertext) return "";
  try {
    const key = await deriveKey();
    const combined = Uint8Array.from(atob(ciphertext), (c) => c.charCodeAt(0));
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      data
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return "";
  }
}

export async function storeApiKey(providerId: string, apiKey: string): Promise<void> {
  const encrypted = await encryptValue(apiKey);
  const store = getAllEncryptedKeys();
  store[providerId] = encrypted;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export async function getApiKey(providerId: string): Promise<string> {
  const store = getAllEncryptedKeys();
  const encrypted = store[providerId];
  if (!encrypted) return "";
  return decryptValue(encrypted);
}

export function removeApiKey(providerId: string): void {
  const store = getAllEncryptedKeys();
  delete store[providerId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function getAllEncryptedKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}