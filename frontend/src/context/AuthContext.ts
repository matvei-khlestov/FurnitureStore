import { createContext } from 'react';
import type { LoginRequest } from '../types/auth.types';
import type { User } from '../types/user.types';

export interface AuthContextValue {
  user: User | null;
  accessToken?: string;
  isAuthenticated: boolean;
  isInitializing: boolean;
  canRemember: boolean;
  login(data: LoginRequest, remember: boolean): Promise<void>;
  logout(): Promise<void>;
  expireSession(token: string): void;
  refreshUser(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
