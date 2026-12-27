import type { ChangePasswordRequest } from '../../types/auth.types';
import type { UserContacts } from '../../types/user.types';
import type { FieldError } from '../../types/api.types';
import { normalizeEmail, validatePassword } from '../auth/validation';

export function normalizeContacts(data: UserContacts): UserContacts {
  return {
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    email: normalizeEmail(data.email),
    phone: data.phone?.trim() || null,
  };
}

export function sameContacts(first: UserContacts, second: UserContacts) {
  return (
    first.firstName === second.firstName &&
    first.lastName === second.lastName &&
    first.email === second.email &&
    first.phone === second.phone
  );
}

export const WRONG_PASSWORD = 'Неверный текущий пароль';

export function validateChangePassword(data: ChangePasswordRequest) {
  const { currentPassword, newPassword, confirmPassword } = data;
  const errors: FieldError[] = [];
  if (!currentPassword)
    errors.push({ field: 'currentPassword', message: 'Введите текущий пароль.' });
  if (newPassword && currentPassword === newPassword)
    errors.push({ field: 'newPassword', message: 'Новый пароль должен отличаться от текущего' });
  const issues = validatePassword({ password: newPassword, confirmPassword });
  for (const issue of issues) {
    if (issue.field !== 'password') errors.push(issue);
    else if (!newPassword || currentPassword !== newPassword) {
      errors.push({
        field: 'newPassword',
        message: newPassword ? issue.message : 'Введите новый пароль.',
      });
    }
  }
  return errors;
}
