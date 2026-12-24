import type { Timestamps } from './api.types';

export type UserRole = 'USER' | 'ADMIN';

export interface UserContacts {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}

export interface User extends UserContacts {
  id: string;
  role: UserRole;
  isActive: boolean;
}

export interface UserProfile extends User, Timestamps {}

export interface CustomerSummary extends User {
  createdAt: string;
  role: 'USER';
}
