import { isRow } from '../validation';

interface Credential {
  userId: string;
  salt: string;
  hash: string;
}

interface TokenRecord {
  userId: string;
  digest: string;
  expiresAt: number;
}

export interface MockAuthData {
  credentials: Credential[];
  sessions: TokenRecord[];
  resetTokens: TokenRecord[];
}

export function createMockAuth(): MockAuthData {
  return {
    credentials: [
      {
        userId: '1',
        salt: '05cb8601-06e6-4ffc-b8e5-339d47373ef7',
        hash: 'b63878e004bf062aff888c08c672a7a3b7f8b9df728b554066c702a34a5ac4c0',
      },
      {
        userId: '2',
        salt: 'f5e53ec2-6396-41bb-801b-bfc1312a2fa5',
        hash: '34a33ab13dc3dca45f87d1987cab579684c27f62812c496083069e2a41081e62',
      },
    ],
    sessions: [],
    resetTokens: [],
  };
}

function isToken(record: unknown): record is TokenRecord {
  return (
    isRow(record) &&
    typeof record.userId === 'string' &&
    typeof record.digest === 'string' &&
    Number.isSafeInteger(record.expiresAt)
  );
}

function isCredential(value: unknown): value is Credential {
  return (
    isRow(value) &&
    typeof value.userId === 'string' &&
    typeof value.salt === 'string' &&
    typeof value.hash === 'string'
  );
}

export function isMockAuth(value: unknown): value is MockAuthData {
  return (
    isRow(value) &&
    Array.isArray(value.credentials) &&
    value.credentials.every(isCredential) &&
    Array.isArray(value.sessions) &&
    value.sessions.every(isToken) &&
    Array.isArray(value.resetTokens) &&
    value.resetTokens.every(isToken)
  );
}

export function readMockAuth(value: unknown): MockAuthData {
  // Stage 1 snapshots predate authentication. Keep the existing users and catalog.
  if (value === undefined) return createMockAuth();
  if (isMockAuth(value)) return value;
  const data = isRow(value) ? value : {};
  return {
    credentials: Array.isArray(data.credentials) ? data.credentials.filter(isCredential) : [],
    sessions: [],
    resetTokens: [],
  };
}

const encoder = new TextEncoder();

function hex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function tokenDigest(token: string) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(token)));
}

export async function hashPassword(password: string, salt: string = crypto.randomUUID()) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 210000,
      hash: 'SHA-256',
    },
    key,
    256,
  );
  return { salt, hash: hex(bits) };
}
