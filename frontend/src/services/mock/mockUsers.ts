import { normalizeEmail, validateContacts } from '../../features/auth/validation';
import {
  normalizeContacts,
  sameContacts,
  validateChangePassword,
  WRONG_PASSWORD,
} from '../../features/profile/validation';
import { ApiError } from '../api/ApiError';
import { profileDto } from '../authValidation';
import type { UserOperations } from '../userService';
import { ProfileConflict } from '../userValidation';
import {
  advanceProfileVersion,
  checkEmailAvailable,
  sessionUser,
  validateFields,
} from './mockAuth';
import { hashPassword, tokenDigest } from './mockCredentials';
import { mockStore } from './mockStore';
import type { MockState } from './seed';

const PROFILE = '/api/users/me';
const PASSWORD = PROFILE + '/password';

function revokeOthers({ auth }: MockState, id: string, digest: string) {
  auth.sessions = auth.sessions.filter((s) => s.userId !== id || s.digest === digest);
  auth.resetTokens = auth.resetTokens.filter((t) => t.userId !== id);
}

function invalidPassword(): never {
  throw new ApiError({
    path: PASSWORD,
    status: 400,
    code: 'VALIDATION_ERROR',
    message: WRONG_PASSWORD,
    fieldErrors: [{ field: 'currentPassword', message: WRONG_PASSWORD }],
  });
}

export const mockUsers: UserOperations = {
  async update(data, token, expectedUpdatedAt, signal) {
    const digest = await tokenDigest(token);
    return mockStore.update(
      (state) => {
        const user = sessionUser(state, digest);
        if (user.updatedAt !== expectedUpdatedAt) throw new ProfileConflict();
        if (
          typeof data.firstName !== 'string' ||
          typeof data.lastName !== 'string' ||
          typeof data.email !== 'string' ||
          (data.phone !== null && typeof data.phone !== 'string')
        )
          validateFields(PROFILE, [{ field: 'profile', message: 'Проверьте данные профиля.' }]);
        const next = normalizeContacts(data);
        validateFields(PROFILE, validateContacts(next));
        if (sameContacts(normalizeContacts(user), next)) return profileDto(user);
        if (normalizeEmail(user.email) !== next.email) {
          checkEmailAvailable(state.users, next.email, PROFILE, user.id);
          revokeOthers(state, user.id, digest);
        }
        Object.assign(user, next);
        advanceProfileVersion(user);
        return profileDto(user);
      },
      signal,
      true,
    );
  },
  async changePassword({ currentPassword, newPassword, confirmPassword }, token, signal) {
    const digest = await tokenDigest(token);
    const credential = await mockStore.read((state) => {
      const user = sessionUser(state, digest);
      if (
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        typeof confirmPassword !== 'string'
      )
        validateFields(PASSWORD, [{ field: 'newPassword', message: 'Проверьте пароли.' }]);
      validateFields(
        PASSWORD,
        validateChangePassword({ currentPassword, newPassword, confirmPassword }),
      );
      return state.auth.credentials.find((c) => c.userId === user.id);
    }, signal);
    if (!credential) invalidPassword();
    const current = await hashPassword(currentPassword, credential.salt);
    if (current.hash !== credential.hash) invalidPassword();
    signal?.throwIfAborted();
    const next = await hashPassword(newPassword);
    await mockStore.update((state) => {
      const user = sessionUser(state, digest);
      // Recheck the exact credential under the write lock after asynchronous PBKDF2.
      const saved = state.auth.credentials.find((c) => c.userId === user.id);
      if (
        !saved ||
        user.id !== credential.userId ||
        saved.salt !== credential.salt ||
        saved.hash !== current.hash
      )
        invalidPassword();
      Object.assign(saved, next);
      revokeOthers(state, user.id, digest);
      advanceProfileVersion(user);
    }, signal);
  },
};
