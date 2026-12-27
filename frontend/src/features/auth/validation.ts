import type { FieldError } from '../../types/api.types';
import type {
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  ForgotPasswordRequest,
} from '../../types/auth.types';
import type { UserContacts } from '../../types/user.types';
import { emailError, phoneError } from '../../utils/contactValidation';

export { normalizeEmail } from '../../utils/contactValidation';

export function validateEmail({ email }: ForgotPasswordRequest): FieldError[] {
  const message = emailError(email);
  return message ? [{ field: 'email', message }] : [];
}

export function validateLogin(data: LoginRequest): FieldError[] {
  const errors = validateEmail(data);
  if (!data.password) errors.push({ field: 'password', message: 'Введите пароль.' });
  return errors;
}

export function validatePassword({
  password,
  confirmPassword,
}: Pick<ResetPasswordRequest, 'password' | 'confirmPassword'>): FieldError[] {
  const errors: FieldError[] = [];
  if (password.length < 8)
    errors.push({ field: 'password', message: 'Пароль должен содержать не менее 8 символов.' });
  if (!confirmPassword) errors.push({ field: 'confirmPassword', message: 'Повторите пароль.' });
  else if (password !== confirmPassword)
    errors.push({ field: 'confirmPassword', message: 'Пароли не совпадают.' });
  return errors;
}

export function validateContacts(data: UserContacts): FieldError[] {
  const errors: FieldError[] = [];
  for (const field of ['firstName', 'lastName'] as const) {
    const name = data[field].trim();
    if (!name)
      errors.push({ field, message: field === 'firstName' ? 'Введите имя.' : 'Введите фамилию.' });
    else if (name.length > 100) errors.push({ field, message: 'Допустимо не более 100 символов.' });
  }
  errors.push(...validateEmail(data));
  const phone = data.phone?.trim();
  const message = phone && phoneError(phone);
  if (message) errors.push({ field: 'phone', message });
  return errors;
}

export function validateRegistration(data: RegisterRequest): FieldError[] {
  const errors = validateContacts({ ...data, phone: data.phone ?? null });
  errors.push(...validatePassword(data));
  if (!data.acceptTerms)
    errors.push({ field: 'acceptTerms', message: 'Для регистрации нужно подтвердить согласие.' });
  return errors;
}
