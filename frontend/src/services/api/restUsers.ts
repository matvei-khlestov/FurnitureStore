import { isProfile, profileDto } from '../authValidation';
import type { UserOperations } from '../userService';
import { httpRequest } from './httpClient';

export const restUsers: UserOperations = {
  async update({ firstName, lastName, email, phone }, token, _expectedUpdatedAt, signal) {
    const profile = await httpRequest('/users/me', {
      method: 'PATCH',
      expectedStatus: 200,
      token,
      signal,
      body: { firstName, lastName, email, phone },
      validate: isProfile,
    });
    return profileDto(profile);
  },
  async changePassword({ currentPassword, newPassword, confirmPassword }, token, signal) {
    await httpRequest('/users/me/password', {
      method: 'PATCH',
      expectedStatus: 204,
      token,
      signal,
      body: { currentPassword, newPassword, confirmPassword },
      validate: (value): value is undefined => value === undefined,
    });
  },
};
