export interface DisclosureRecord {
  invoiceId: string;
  chainId: 56;
  tokenSymbol: string;
  amount: string;
  relayerFee: string;
  recipientStealth: string;
  timestamp: string;
  memo: string;
  auditorLabel: string;
}

export type DisclosableField = keyof DisclosureRecord;

export const ALL_DISCLOSABLE_FIELDS: readonly DisclosableField[] = [
  'invoiceId',
  'chainId',
  'tokenSymbol',
  'amount',
  'relayerFee',
  'recipientStealth',
  'timestamp',
  'memo',
  'auditorLabel',
] as const;

export interface EncryptedDisclosurePackage {
  version: 'shadedesk-vk-v1';
  algorithm: 'AES-256-GCM';
  ivBase64Url: string;
  ciphertextBase64Url: string;
  disclosedFields: DisclosableField[];
  sha256Commitment: string; // On-chain anchor hash for ShadeDeskTreasury.anchorDisclosure
  createdAt: string;
}

export interface ViewingKeyVerificationResult {
  valid: boolean;
  commitmentMatch: boolean;
  decryptedPayload?: Partial<DisclosureRecord>;
  computedCommitment: string;
  error?: string;
}

const DISCLOSABLE_FIELD_SET = new Set<string>(ALL_DISCLOSABLE_FIELDS);
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const HEX32_RE = /^0x[0-9a-fA-F]{64}$/;

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  if (typeof str !== 'string' || !BASE64URL_RE.test(str) || str.length % 4 === 1) {
    throw new Error('Invalid base64url encoding');
  }
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  if (toBase64Url(out) !== str) {
    throw new Error('Non-canonical base64url encoding');
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const al = a.toLowerCase();
  const bl = b.toLowerCase();
  if (al.length !== bl.length) return false;
  let diff = 0;
  for (let i = 0; i < al.length; i++) {
    diff |= al.charCodeAt(i) ^ bl.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  return '0x' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function canonicalJson(value: unknown, seen = new Set<object>()): string {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error('Cannot canonically serialize non-finite number');
    }
    return JSON.stringify(value);
  }
  if (seen.has(value)) {
    throw new Error('Cannot canonically serialize circular structure');
  }
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      return '[' + value.map((v) => canonicalJson(v === undefined ? null : v, seen)).join(',') + ']';
    }
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj)
      .filter((k) => !DANGEROUS_KEYS.has(k) && obj[k] !== undefined)
      .sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJson(obj[k], seen)).join(',') + '}';
  } finally {
    seen.delete(value);
  }
}

export async function computeCommitmentHash(data: {
  version: string;
  algorithm: string;
  ivBase64Url: string;
  ciphertextBase64Url: string;
  disclosedFields: readonly string[];
}): Promise<string> {
  const canonical = canonicalJson({
    algorithm: data.algorithm,
    ciphertextBase64Url: data.ciphertextBase64Url,
    disclosedFields: [...data.disclosedFields].sort(),
    ivBase64Url: data.ivBase64Url,
    version: data.version,
  });
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return bytesToHex(new Uint8Array(digest));
}

export async function generateViewingKey(): Promise<string> {
  const key = await globalThis.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
  const raw = new Uint8Array(await globalThis.crypto.subtle.exportKey('raw', key));
  return `sdk1:${toBase64Url(raw)}`;
}

async function importViewingKey(viewingKey: string): Promise<CryptoKey> {
  if (typeof viewingKey !== 'string' || !viewingKey.startsWith('sdk1:')) {
    throw new Error('Invalid viewing key prefix (expected sdk1:)');
  }
  const encoded = viewingKey.slice(5);
  if (encoded.length !== 43) {
    throw new Error('Invalid viewing key length (expected 32-byte base64url key)');
  }
  const raw = fromBase64Url(encoded);
  if (raw.byteLength !== 32) {
    throw new Error(`Invalid viewing key length: expected 32 bytes, got ${raw.byteLength}`);
  }
  return globalThis.crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function createSelectiveDisclosure(
  record: DisclosureRecord,
  selectedFields: readonly DisclosableField[],
  existingViewingKey?: string,
): Promise<{
  viewingKey: string;
  pkg: EncryptedDisclosurePackage;
}> {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('Disclosure record must be a plain object');
  }
  if (!Array.isArray(selectedFields) || !selectedFields.length) {
    throw new Error('Select at least one field to disclose');
  }
  for (const field of selectedFields) {
    if (typeof field !== 'string' || !DISCLOSABLE_FIELD_SET.has(field)) {
      throw new Error(`Unsupported disclosure field: ${String(field).slice(0, 32)}`);
    }
  }
  const uniqueFields = Array.from(new Set(selectedFields)).sort() as DisclosableField[];
  const filtered: Record<string, string | number> = {};
  for (const field of uniqueFields) {
    if (!Object.prototype.hasOwnProperty.call(record, field) || record[field] === undefined) {
      throw new Error(`Missing disclosure field in record: ${field}`);
    }
    filtered[field] = record[field];
  }

  const viewingKey = existingViewingKey ?? (await generateViewingKey());
  const cryptoKey = await importViewingKey(viewingKey);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);

  const plaintext = new TextEncoder().encode(canonicalJson(filtered));
  const ciphertextBuf = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: 128 },
    cryptoKey,
    plaintext,
  );

  const ivBase64Url = toBase64Url(iv);
  const ciphertextBase64Url = toBase64Url(new Uint8Array(ciphertextBuf));
  const sha256Commitment = await computeCommitmentHash({
    version: 'shadedesk-vk-v1',
    algorithm: 'AES-256-GCM',
    ivBase64Url,
    ciphertextBase64Url,
    disclosedFields: uniqueFields,
  });

  return {
    viewingKey,
    pkg: {
      version: 'shadedesk-vk-v1',
      algorithm: 'AES-256-GCM',
      ivBase64Url,
      ciphertextBase64Url,
      disclosedFields: uniqueFields,
      sha256Commitment,
      createdAt: new Date().toISOString(),
    },
  };
}

export async function verifyAndDecryptDisclosure(
  pkg: EncryptedDisclosurePackage,
  viewingKey: string,
  expectedOnChainCommitment?: string,
): Promise<ViewingKeyVerificationResult> {
  if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment: '0x',
      error: 'Malformed disclosure package',
    };
  }
  if (pkg.version !== 'shadedesk-vk-v1' || pkg.algorithm !== 'AES-256-GCM') {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment: '0x',
      error: 'Unsupported disclosure package version or cipher',
    };
  }
  if (
    !Array.isArray(pkg.disclosedFields) ||
    pkg.disclosedFields.length === 0 ||
    pkg.disclosedFields.some((f) => typeof f !== 'string' || !DISCLOSABLE_FIELD_SET.has(f))
  ) {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment: '0x',
      error: 'Invalid or unsupported disclosedFields list',
    };
  }
  const uniqueFields = new Set(pkg.disclosedFields);
  if (uniqueFields.size !== pkg.disclosedFields.length) {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment: '0x',
      error: 'Duplicate fields in disclosedFields list',
    };
  }

  let iv: Uint8Array<ArrayBuffer>;
  let ciphertext: Uint8Array<ArrayBuffer>;
  try {
    iv = fromBase64Url(pkg.ivBase64Url);
    ciphertext = fromBase64Url(pkg.ciphertextBase64Url);
    if (iv.byteLength !== 12) throw new Error('IV must be 12 bytes (96-bit)');
    if (ciphertext.byteLength < 16) throw new Error('Ciphertext shorter than 128-bit GCM tag');
  } catch (err) {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment: '0x',
      error: `Invalid package encoding: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const computedCommitment = await computeCommitmentHash({
    version: pkg.version,
    algorithm: pkg.algorithm,
    ivBase64Url: pkg.ivBase64Url,
    ciphertextBase64Url: pkg.ciphertextBase64Url,
    disclosedFields: pkg.disclosedFields,
  });

  const targetCommitment = expectedOnChainCommitment ?? pkg.sha256Commitment;
  if (typeof targetCommitment !== 'string' || !HEX32_RE.test(targetCommitment)) {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment,
      error: 'Invalid expected SHA-256 commitment format (expected 32-byte 0x hex)',
    };
  }
  const commitmentMatch = timingSafeEqualHex(computedCommitment, targetCommitment);
  if (!commitmentMatch) {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment,
      error: 'SHA-256 commitment mismatch: package metadata or ciphertext was tampered',
    };
  }

  try {
    const cryptoKey = await importViewingKey(viewingKey);
    const plainBuf = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, tagLength: 128 },
      cryptoKey,
      ciphertext,
    );
    const rawParsed: unknown = JSON.parse(new TextDecoder().decode(plainBuf));
    if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
      throw new Error('Decrypted payload is not an object');
    }
    const keys = Object.keys(rawParsed);
    for (const k of keys) {
      if (DANGEROUS_KEYS.has(k) || !uniqueFields.has(k as DisclosableField)) {
        throw new Error(`Decrypted payload contains unexpected key: ${k.slice(0, 32)}`);
      }
    }
    const sanitized: Partial<DisclosureRecord> = {};
    for (const k of keys as DisclosableField[]) {
      (sanitized as Record<string, unknown>)[k] = (rawParsed as Record<string, unknown>)[k];
    }
    return {
      valid: true,
      commitmentMatch: true,
      computedCommitment,
      decryptedPayload: sanitized,
    };
  } catch (err) {
    return {
      valid: false,
      commitmentMatch: true,
      computedCommitment,
      error: `AES-256-GCM authentication failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
