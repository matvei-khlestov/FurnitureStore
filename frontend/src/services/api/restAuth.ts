import type { AuthService } from '../authService';
import { isLoginResponse, isProfile, isUser, profileDto, userDto } from '../authValidation';
import { isMessage } from '../validation';
import { httpRequest } from './httpClient';
import { ApiError } from './ApiError';

export const restAuth: AuthService = {
  register: async (body) =>
    userDto(await httpRequest('/auth/register', { method: 'POST', body, validate: isUser })),
  async login(body) {
    const { user, accessToken, tokenType, expiresIn } = await httpRequest('/auth/login', {
      method: 'POST',
      body,
      validate: isLoginResponse,
    });
    return { user: userDto(user), accessToken, tokenType, expiresIn };
  },
  async logout(token) {
    await httpRequest('/auth/logout', { method: 'POST', token });
  },
  getMe: async (token, signal) =>
    profileDto(
      await httpRequest('/users/me', { token, signal, expectedStatus: 200, validate: isProfile }),
    ),
  async forgotPassword(body) {
    try {
      await httpRequest('/auth/forgot-password', { method: 'POST', body, validate: isMessage });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      if (!['ACCOUNT_DISABLED', 'RESOURCE_NOT_FOUND', 'USER_NOT_FOUND'].includes(error.code)) {
        throw new ApiError(
          {
            status: error.status,
            code: error.code,
            path: error.path,
            message: 'Не удалось обработать запрос. Попробуйте позже.',
          },
          error,
        );
      }
    }
    return {
      message: 'Если этот адрес зарегистрирован, вы получите инструкции по восстановлению пароля.',
    };
  },
  resetPassword: (body) =>
    httpRequest('/auth/reset-password', { method: 'POST', body, validate: isMessage }),
};
