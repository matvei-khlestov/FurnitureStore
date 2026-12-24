import type { User, UserContacts } from './user.types';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: User;
}

export interface RegisterRequest extends Omit<UserContacts, 'phone'> {
  phone?: string | null;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export type ForgotPasswordRequest = Pick<LoginRequest, 'email'>;

export interface ResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
