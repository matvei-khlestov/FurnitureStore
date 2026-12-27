import type { User, UserProfile } from '../types/user.types';
import type { LoginResponse } from '../types/auth.types';
import { isRow, isText, hasDates } from './validation';

export function isUser(value: unknown): value is User {
  return (
    isRow(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    typeof value.email === 'string' &&
    isText(value.phone) &&
    typeof value.isActive === 'boolean' &&
    (value.role === 'USER' || value.role === 'ADMIN')
  );
}

export function isProfile(value: unknown): value is UserProfile {
  return isRow(value) && hasDates(value) && isUser(value);
}

export function userDto({ id, firstName, lastName, email, phone, role, isActive }: User): User {
  return { id, firstName, lastName, email, phone, role, isActive };
}

export function profileDto(user: UserProfile): UserProfile {
  return { ...userDto(user), createdAt: user.createdAt, updatedAt: user.updatedAt };
}

export function isLoginResponse(value: unknown): value is LoginResponse {
  return (
    isRow(value) &&
    typeof value.accessToken === 'string' &&
    !!value.accessToken.trim() &&
    value.tokenType === 'Bearer' &&
    typeof value.expiresIn === 'number' &&
    Number.isSafeInteger(value.expiresIn) &&
    value.expiresIn > 0 &&
    isUser(value.user)
  );
}
