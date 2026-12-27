import { USE_MOCK_API } from '../config/env';
import type { MessageResponse } from '../types/api.types';
import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  ResetPasswordRequest,
} from '../types/auth.types';
import type { User, UserProfile } from '../types/user.types';
import { restAuth } from './api/restAuth';
import { mockAuth } from './mock/mockAuth';

export interface AuthService {
  register(data: RegisterRequest): Promise<User>;
  login(data: LoginRequest): Promise<LoginResponse>;
  logout(token: string): Promise<void>;
  getMe(token: string, signal?: AbortSignal): Promise<UserProfile>;
  forgotPassword(
    data: ForgotPasswordRequest,
    preview?: (token: string) => void,
  ): Promise<MessageResponse>;
  resetPassword(data: ResetPasswordRequest): Promise<MessageResponse>;
  checkResetToken?(token: string): Promise<boolean>;
  watchUser?(id: string, refresh: () => void): () => void;
  demoNotice?: string;
}

export const authService: AuthService = USE_MOCK_API ? mockAuth : restAuth;
