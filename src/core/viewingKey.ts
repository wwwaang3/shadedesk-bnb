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

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return '0x' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v) => canonicalJson(v)).join(',') + ']';
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJson(obj[k])).join(',') + '}';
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
  if (!viewingKey.startsWith('sdk1:')) {
    throw new Error('Invalid viewing key prefix (expected sdk1:)');
  }
  const raw = fromBase64Url(viewingKey.slice(5));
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
  if (!selectedFields.length) {
    throw new Error('Select at least one field to disclose');
  }
  const uniqueFields = Array.from(new Set(selectedFields)).sort() as DisclosableField[];
  const filtered: Record<string, string | number> = {};
  for (const field of uniqueFields) {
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
  if (pkg.version !== 'shadedesk-vk-v1' || pkg.algorithm !== 'AES-256-GCM') {
    return {
      valid: false,
      commitmentMatch: false,
      computedCommitment: '0x',
      error: 'Unsupported disclosure package version or cipher',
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
  const commitmentMatch = computedCommitment.toLowerCase() === targetCommitment.toLowerCase();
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
    const iv = fromBase64Url(pkg.ivBase64Url);
    const ciphertext = fromBase64Url(pkg.ciphertextBase64Url);
    const plainBuf = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, tagLength: 128 },
      cryptoKey,
      ciphertext,
    );
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf)) as Partial<DisclosureRecord>;
    return {
      valid: true,
      commitmentMatch: true,
      computedCommitment,
      decryptedPayload: parsed,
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
