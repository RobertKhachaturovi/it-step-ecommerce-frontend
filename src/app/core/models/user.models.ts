import { ApiResponse } from './auth.models';

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  isEmailConfirmed: boolean;
}

export interface EditProfileRequest {
  fullName: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export type UserActionResponse = ApiResponse<number>;
