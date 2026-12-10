import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { AdapterContext, SecretRecord, SecretStore } from "@rakazo/adapter-kit";

/** AES-256-GCM tag length: Node's default, which every stored secret was sealed with. */
const AUTH_TAG_LENGTH = 16;
const IV_LENGTH = 12;

function keyFrom(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

export class EncryptedSecretStore implements SecretStore {
  constructor(private readonly encryptionKey: string) {}

  describe() {
    return {
      id: "app-encrypted",
      contractVersion: "1",
      adapterVersion: "0.1.0",
      capabilities: { rotate: true },
    };
  }

  async put(plaintext: string, _context: AdapterContext): Promise<SecretRecord> {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv("aes-256-gcm", keyFrom(this.encryptionKey), iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    const ciphertext = Buffer.concat([iv, tag, enc]).toString("base64");
    return { id: randomBytes(12).toString("hex"), ciphertext };
  }

  async get(id: string, _context: AdapterContext): Promise<string> {
    throw new Error(`SecretStore.get requires persistence; use load(${id})`);
  }

  load(ciphertext: string): string {
    const buf = Buffer.from(ciphertext, "base64");
    const iv = buf.subarray(0, IV_LENGTH);
    const tag = buf.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const enc = buf.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
    // A blob shorter than iv + tag would otherwise hand setAuthTag a truncated (forgeable) tag.
    if (tag.length !== AUTH_TAG_LENGTH) throw new Error("Encrypted secret is malformed");
    const decipher = createDecipheriv("aes-256-gcm", keyFrom(this.encryptionKey), iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  }

  redact(value: string): string {
    return value
      .replace(/sk-[a-zA-Z0-9-_]{8,}/g, "[redacted]")
      .replace(/eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g, "[redacted]");
  }
}
