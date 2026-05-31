export const VERIFICATION_REQUIRED = 'Verification';

export interface ParsedAuthData {
  token: string;
  expiration: string | null;
  refreshToken?: string | null;
}

const TOKEN_FIELD_KEYS = [
  'token',
  'Token',
  'accessToken',
  'AccessToken',
  'jwt',
  'Jwt',
  'jwtToken',
  'JwtToken'
] as const;

const REFRESH_FIELD_KEYS = ['refreshToken', 'RefreshToken'] as const;

const EXPIRATION_FIELD_KEYS = [
  'expiration',
  'Expiration',
  'expiresAt',
  'ExpiresAt',
  'expiry',
  'Expiry'
] as const;

export function isVerificationRequired(value: unknown): boolean {
  return value === VERIFICATION_REQUIRED;
}

export function normalizeBearerToken(raw: string): string {
  return raw.trim().replace(/^Bearer\s+/i, '');
}

export function isJwtFormat(token: string | null | undefined): token is string {
  if (!token || token === 'undefined' || token === 'null') {
    return false;
  }

  const parts = normalizeBearerToken(token).split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

export function parseAuthValue(value: unknown): ParsedAuthData | null {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    if (value === VERIFICATION_REQUIRED) {
      return null;
    }

    const token = normalizeBearerToken(value);
    if (!isJwtFormat(token)) {
      return null;
    }

    return { token, expiration: getJwtExpiration(token) };
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const token = readFirstString(record, TOKEN_FIELD_KEYS);

    if (!token || !isJwtFormat(token)) {
      return null;
    }

    const refreshToken = readFirstString(record, REFRESH_FIELD_KEYS);
    const expiration =
      readFirstString(record, EXPIRATION_FIELD_KEYS) ?? getJwtExpiration(token);

    return {
      token: normalizeBearerToken(token),
      expiration,
      refreshToken: refreshToken ?? null
    };
  }

  return null;
}

/** Walk nested API payloads to find JWT (login/verify may wrap token deeply). */
export function extractAuthFromValue(value: unknown, depth = 0): ParsedAuthData | null {
  if (depth > 4 || value == null) {
    return null;
  }

  const direct = parseAuthValue(value);
  if (direct) {
    return direct;
  }

  if (typeof value === 'object') {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      const found = extractAuthFromValue(nested, depth + 1);
      if (found) {
        return found;
      }
    }
  }

  return null;
}

export function getJwtExpiration(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }

    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof decoded.exp === 'number') {
      return new Date(decoded.exp * 1000).toISOString();
    }
  } catch {
    return null;
  }

  return null;
}

function readFirstString(
  record: Record<string, unknown>,
  keys: readonly string[]
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }
  return undefined;
}
