export const VERIFICATION_REQUIRED = 'Verification';

export interface ParsedAuthData {
  token: string;
  expiration: string | null;
}

export function isVerificationRequired(value: unknown): boolean {
  return value === VERIFICATION_REQUIRED;
}

export function parseAuthValue(value: unknown): ParsedAuthData | null {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    if (value === VERIFICATION_REQUIRED) {
      return null;
    }
    return { token: value, expiration: getJwtExpiration(value) };
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const token = (record['token'] ?? record['Token']) as string | undefined;
    const expiration = (record['expiration'] ?? record['Expiration']) as string | undefined;

    if (!token) {
      return null;
    }

    return {
      token,
      expiration: expiration ?? getJwtExpiration(token)
    };
  }

  return null;
}

export function isJwtFormat(token: string | null | undefined): boolean {
  if (!token || token === 'undefined' || token === 'null') {
    return false;
  }

  const parts = token.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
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
