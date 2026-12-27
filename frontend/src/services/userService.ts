import { USE_MOCK_API } from '../config/env';
import { normalizeContacts } from '../features/profile/validation';
import type { ChangePasswordRequest } from '../types/auth.types';
import type { UserContacts, UserProfile } from '../types/user.types';
import { authService } from './authService';
import { restUsers } from './api/restUsers';
import { mockUsers } from './mock/mockUsers';
import { ProfileConflict } from './userValidation';

export interface UserOperations {
  update(
    data: UserContacts,
    token: string,
    expectedUpdatedAt: string,
    signal?: AbortSignal,
  ): Promise<UserProfile>;
  changePassword(data: ChangePasswordRequest, token: string, signal?: AbortSignal): Promise<void>;
}

const operations = USE_MOCK_API ? mockUsers : restUsers;

export const userService = {
  getMe: authService.getMe,
  async update(data: UserContacts, token: string, original: UserProfile, signal?: AbortSignal) {
    const current = await authService.getMe(token, signal);
    if (current.id !== original.id || current.updatedAt !== original.updatedAt)
      throw new ProfileConflict();
    return operations.update(normalizeContacts(data), token, original.updatedAt, signal);
  },
  changePassword: operations.changePassword,
};
