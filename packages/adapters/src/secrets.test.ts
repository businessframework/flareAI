import { describe, expect, it } from "vitest";
import { EncryptedSecretStore } from "./secrets.js";

// AES-256-GCM tag pinning [SEC-SEMGREP-FIX-RULES]: secrets stored before authTagLength was pinned
// keep loading, and a blob whose tag is not 16 bytes is refused.
describe("EncryptedSecretStore auth tag length", () => {
  const store = new EncryptedSecretStore("legacy-encryption-key");
  const context = {} as Parameters<EncryptedSecretStore["put"]>[1];

  // Sealed by the previous put() (createCipheriv with no options, so Node's default 16-byte tag).
  const legacy = "Zs7JbjcGpVQxA1zWYc3+uvxtOW78ifEvggZzwxru3MkZgq7F3HXXLQ0oW2Ycd88ORxY=";

  it("loads a secret stored before the tag length was pinned", () => {
    expect(store.load(legacy)).toBe("sk-legacy-secret-value");
  });

  it("round-trips with a 16-byte tag", async () => {
    const { ciphertext } = await store.put("hello", context);
    expect(Buffer.from(ciphertext, "base64").length).toBe(12 + 16 + 5);
    expect(store.load(ciphertext)).toBe("hello");
  });

  it("rejects a blob whose tag is truncated", () => {
    // iv (12) + first 4 tag bytes: the old code handed setAuthTag a 4-byte tag.
    const truncated = Buffer.from(legacy, "base64").subarray(0, 16).toString("base64");
    expect(() => store.load(truncated)).toThrow("Encrypted secret is malformed");
  });
});
