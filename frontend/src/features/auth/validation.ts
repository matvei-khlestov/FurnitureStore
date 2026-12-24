import type { FieldError } from '../../types/api.types';
import type {
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  ForgotPasswordRequest,
} from '../../types/auth.types';

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateEmail({ email }: ForgotPasswordRequest): FieldError[] {
  const value = normalizeEmail(email);
  if (!value) return [{ field: 'email', message: 'Введите электронную почту.' }];
  if (
    value.length > 255 ||
    !/^[^\s@.]+(?:\.[^\s@.]+)*@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+$/u.test(value) ||
    /[@.]-|-(?:\.|$)/.test(value.slice(value.indexOf('@')))
  ) {
    return [{ field: 'email', message: 'Укажите корректный адрес электронной почты.' }];
  }
  return [];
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

export function validateRegistration(data: RegisterRequest): FieldError[] {
  const errors: FieldError[] = [];
  for (const field of ['firstName', 'lastName'] as const) {
    const name = data[field].trim();
    if (!name)
      errors.push({ field, message: field === 'firstName' ? 'Введите имя.' : 'Введите фамилию.' });
    else if (name.length > 100) errors.push({ field, message: 'Допустимо не более 100 символов.' });
  }
  errors.push(...validateEmail(data));
  const phone = data.phone?.trim();
  if (
    phone &&
    (phone.length > 20 ||
      !/^\+?\d+(?:[ -]?\(\d+\))?(?:[ -]?\d)*$/.test(phone) ||
      !/^\d{10,15}$/.test(phone.replace(/\D/g, '')))
  ) {
    errors.push({ field: 'phone', message: 'Введите номер телефона, например +7 900 000-00-00.' });
  }
  errors.push(...validatePassword(data));
  if (!data.acceptTerms)
    errors.push({ field: 'acceptTerms', message: 'Для регистрации нужно подтвердить согласие.' });
  return errors;
}
