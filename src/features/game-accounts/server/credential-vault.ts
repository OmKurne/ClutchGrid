import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

import type { LinkedGameAccountCredential } from "@prisma/client";

import type { ProviderCredentialBundle } from "@/features/game-accounts/domain/provider";
import { env } from "@/server/env";

const ENCRYPTION_VERSION = "v1";
const IV_LENGTH_BYTES = 12;

function buildEncryptionKey() {
  return createHash("sha256")
    .update(`vio:integration:${env.INTEGRATION_TOKEN_SECRET}`)
    .digest();
}

function sealSecret(secret: string) {
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv("aes-256-gcm", buildEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    ENCRYPTION_VERSION,
    iv.toString("base64url"),
    authTag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

function openSecret(sealedValue: string) {
  const [version, iv, authTag, encrypted] = sealedValue.split(".");

  if (
    version !== ENCRYPTION_VERSION ||
    !iv ||
    !authTag ||
    !encrypted
  ) {
    throw new Error("Stored provider credential is invalid.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    buildEncryptionKey(),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(authTag, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function buildTokenPreview(token: string) {
  const suffix = token.slice(-6);
  return `...${suffix}`;
}

export function sealCredentialBundle(bundle: ProviderCredentialBundle) {
  return {
    encryptedAccessToken: bundle.accessToken
      ? sealSecret(bundle.accessToken)
      : undefined,
    encryptedRefreshToken: bundle.refreshToken
      ? sealSecret(bundle.refreshToken)
      : undefined,
    tokenPreview:
      bundle.tokenPreview ??
      (bundle.accessToken ? buildTokenPreview(bundle.accessToken) : undefined),
    expiresAt: bundle.expiresAt,
    scopes: bundle.scopes ?? [],
  };
}

export function openCredentialBundle(
  credential: Pick<
    LinkedGameAccountCredential,
    | "encryptedAccessToken"
    | "encryptedRefreshToken"
    | "tokenPreview"
    | "expiresAt"
    | "scopes"
  > | null,
): ProviderCredentialBundle | null {
  if (!credential) {
    return null;
  }

  return {
    accessToken: credential.encryptedAccessToken
      ? openSecret(credential.encryptedAccessToken)
      : undefined,
    refreshToken: credential.encryptedRefreshToken
      ? openSecret(credential.encryptedRefreshToken)
      : undefined,
    tokenPreview: credential.tokenPreview ?? undefined,
    expiresAt: credential.expiresAt ?? undefined,
    scopes: credential.scopes,
  };
}
