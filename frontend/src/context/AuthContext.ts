import { createContext, type RefObject } from 'react';
import type { LoginRequest } from '../types/auth.types';
import type { User, UserProfile } from '../types/user.types';

export type LogoutGuard = (proceed: () => void) => void;

export interface AuthContextValue {
  user: User | null;
  accessToken?: string;
  isAuthenticated: boolean;
  isInitializing: boolean;
  canRemember: boolean;
  login(data: LoginRequest, remember: boolean): Promise<void>;
  logout(): Promise<void>;
  logoutGuardRef: RefObject<LogoutGuard | null>;
  expireSession(token: string): void;
  refreshUser(signal?: AbortSignal): Promise<void>;
  applyProfile(profile: UserProfile): void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
