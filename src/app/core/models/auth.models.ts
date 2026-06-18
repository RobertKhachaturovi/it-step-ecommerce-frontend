export interface RegisterDto {
  fullName?: string;
  email?: string;
  password?: string;
}

export interface LoginDto {
  email?: string;
  password?: string;
}

export interface VerifyEmailDto {
  email?: string;
  code?: string;
}

export interface ResetPasswordDto {
  email?: string;
  password?: string;
  code?: string;
}

export interface ChangePasswordDto {
  oldPassword?: string;
  newPassword?: string;
}

export interface EditProfileDto {
  fullName?: string;
}

export interface ApiResponse<T> {
  status: number;
  value: T;
  message: string | null;
  errors: string[] | null;
  isSuccess: boolean;
  statusCode: number;
}

/** Backend may return a JWT string directly or a token object (legacy/future). */
export type AuthResponse = string | {
  token: string;
  refreshToken?: string;
  expiration?: string;
};

export enum UserRole {
  Admin = 'Admin',
  User = 'User'
}

export interface JwtPayload {
  sub?: string;
  email?: string;
  name?: string;
  role?: string;
  exp?: number;
  iat?: number;
  [key: string]: any;
}
