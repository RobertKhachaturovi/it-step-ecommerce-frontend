export interface JwtUserClaims {
  fullName: string;
  email: string;
  role: string;
}

export function getJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const segment = token.split('.')[1];
    if (!segment) {
      return null;
    }

    const json = atob(segment.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getUserClaimsFromToken(token: string | null): JwtUserClaims | null {
  if (!token) {
    return null;
  }

  const payload = getJwtPayload(token);
  if (!payload) {
    return null;
  }

  const role =
    payload['role'] ??
    payload['Role'] ??
    payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

  return {
    fullName: String(payload['FullName'] ?? payload['fullName'] ?? '').trim(),
    email: String(payload['Email'] ?? payload['email'] ?? '').trim(),
    role: String(role ?? 'Member').trim()
  };
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
