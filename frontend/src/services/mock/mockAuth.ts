import {
  normalizeEmail,
  validateEmail,
  validateLogin,
  validatePassword,
  validateRegistration,
} from '../../features/auth/validation';
import type { FieldError } from '../../types/api.types';
import type { User, UserProfile } from '../../types/user.types';
import type { AuthService } from '../authService';
import { profileDto, userDto } from '../authValidation';
import { ApiError } from '../api/ApiError';
import { mockStore } from './mockStore';
import { hashPassword, tokenDigest } from './mockCredentials';
import type { MockState } from './seed';

const SESSION_SECONDS = 7 * 24 * 60 * 60;
const RESET_LIFETIME = 15 * 60 * 1000;

export function validateFields(path: string, fieldErrors: FieldError[]) {
  if (fieldErrors.length)
    throw new ApiError({
      path,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Проверьте введённые данные.',
      fieldErrors,
    });
}

export function checkEmailAvailable(users: User[], email: string, path: string, ownerId?: string) {
  if (users.some((user) => user.id !== ownerId && normalizeEmail(user.email) === email)) {
    const message = 'Пользователь с такой электронной почтой уже существует.';
    throw new ApiError({
      path,
      status: 409,
      code: 'EMAIL_ALREADY_EXISTS',
      message,
      fieldErrors: [{ field: 'email', message }],
    });
  }
}

export function advanceProfileVersion(user: UserProfile) {
  const previous = Date.parse(user.updatedAt);
  user.updatedAt = new Date(
    Math.max(Date.now(), Number.isFinite(previous) ? previous + 1 : 0),
  ).toISOString();
}

function invalidCredentials() {
  return new ApiError({
    path: '/api/auth/login',
    status: 401,
    code: 'INVALID_CREDENTIALS',
    message: 'Неверная электронная почта или пароль.',
  });
}

function checkActive(user: User, path: string) {
  if (!user.isActive)
    throw new ApiError({
      path,
      status: 403,
      code: 'ACCOUNT_DISABLED',
      message: 'Учётная запись неактивна.',
    });
}

function resetUser(state: MockState, digest: string) {
  const grant = state.auth.resetTokens.find(
    (item) => item.digest === digest && item.expiresAt > Date.now(),
  );
  return state.users.find((user) => user.id === grant?.userId && user.isActive);
}

export function sessionUser({ users, auth }: MockState, digest: string) {
  const session = auth.sessions.find(
    (item) => item.digest === digest && item.expiresAt > Date.now(),
  );
  const user = users.find((item) => item.id === session?.userId);
  if (!user)
    throw new ApiError({
      path: '/api/users/me',
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Войдите в аккаунт заново.',
    });
  checkActive(user, '/api/users/me');
  return user;
}

export const mockAuth: AuthService = {
  watchUser: mockStore.watchUser,
  demoNotice: 'Демонстрационный режим. Используйте вымышленные данные и тестовый пароль.',
  async register(data) {
    const path = '/api/auth/register';
    validateFields(path, validateRegistration(data));
    const email = normalizeEmail(data.email);
    const credentials = await hashPassword(data.password);
    return mockStore.update(({ users, auth }) => {
      checkEmailAvailable(users, email, path);
      const lastId = users.reduce(
        (max, user) => (BigInt(user.id) > max ? BigInt(user.id) : max),
        0n,
      );
      const user: User = {
        id: String(lastId + 1n),
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email,
        phone: data.phone?.trim() || null,
        role: 'USER',
        isActive: true,
      };
      const now = new Date().toISOString();
      users.push({ ...user, createdAt: now, updatedAt: now });
      auth.credentials.push({ userId: user.id, ...credentials });
      return user;
    });
  },

  async login(data) {
    validateFields('/api/auth/login', validateLogin(data));
    const email = normalizeEmail(data.email);
    const credential = await mockStore.read(({ users, auth }) => {
      const user = users.find((item) => normalizeEmail(item.email) === email);
      return auth.credentials.find((item) => item.userId === user?.id);
    });
    if (!credential) throw invalidCredentials();
    const { hash } = await hashPassword(data.password, credential.salt);
    if (hash !== credential.hash) throw invalidCredentials();
    const accessToken = 'mock-session-' + crypto.randomUUID();
    const digest = await tokenDigest(accessToken);
    return mockStore.update(({ users, auth }) => {
      const user = users.find((item) => item.id === credential.userId);
      if (
        !user ||
        normalizeEmail(user.email) !== email ||
        !auth.credentials.some((item) => item.userId === user.id && item.hash === hash)
      )
        throw invalidCredentials();
      checkActive(user, '/api/auth/login');
      auth.sessions = auth.sessions.filter((session) => session.expiresAt > Date.now());
      auth.sessions.push({
        userId: user.id,
        digest,
        expiresAt: Date.now() + SESSION_SECONDS * 1000,
      });
      return {
        user: userDto(user),
        accessToken,
        tokenType: 'Bearer',
        expiresIn: SESSION_SECONDS,
      };
    });
  },

  async getMe(token, signal) {
    const digest = await tokenDigest(token);
    return mockStore.read((state) => profileDto(sessionUser(state, digest)), signal);
  },

  async logout(token) {
    const digest = await tokenDigest(token);
    await mockStore.update(({ auth }) => {
      auth.sessions = auth.sessions.filter((item) => item.digest !== digest);
    });
  },

  async forgotPassword(data, preview) {
    validateFields('/api/auth/forgot-password', validateEmail(data));
    const email = normalizeEmail(data.email);
    const token = 'mock-reset-' + crypto.randomUUID();
    const digest = await tokenDigest(token);
    const issued = await mockStore.update(({ users, auth }) => {
      const user = users.find((item) => item.isActive && normalizeEmail(item.email) === email);
      if (!user) return false;
      auth.resetTokens = auth.resetTokens.filter(
        (item) => item.userId !== user.id && item.expiresAt > Date.now(),
      );
      auth.resetTokens.push({ userId: user.id, digest, expiresAt: Date.now() + RESET_LIFETIME });
      return true;
    });
    if (issued) preview?.(token);
    return { message: 'Запрос обработан в демонстрационном режиме. Письма не отправляются.' };
  },

  async checkResetToken(token) {
    const digest = await tokenDigest(token);
    return mockStore.read((state) => !!resetUser(state, digest));
  },

  async resetPassword(data) {
    validateFields('/api/auth/reset-password', validatePassword(data));
    const digest = await tokenDigest(data.token);
    const credential = await hashPassword(data.password);
    return mockStore.update((state) => {
      const user = resetUser(state, digest);
      if (!user)
        throw new ApiError({
          path: '/api/auth/reset-password',
          status: 400,
          code: 'INVALID_RESET_TOKEN',
          message: 'Ссылка недействительна или срок её действия истёк.',
        });
      const { auth } = state;
      auth.credentials = auth.credentials.filter((item) => item.userId !== user.id);
      auth.credentials.push({ userId: user.id, ...credential });
      auth.resetTokens = auth.resetTokens.filter((item) => item.userId !== user.id);
      auth.sessions = auth.sessions.filter((item) => item.userId !== user.id);
      advanceProfileVersion(user);
      return { message: 'Пароль успешно изменён.' };
    });
  },
};
