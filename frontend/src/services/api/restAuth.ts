import type { AuthService } from '../authService';
import { isLoginResponse, isProfile, isUser } from '../authValidation';
import { isMessage } from '../validation';
import { httpRequest } from './httpClient';
import { ApiError } from './ApiError';

export const restAuth: AuthService = {
  register: (body) => httpRequest('/auth/register', { method: 'POST', body, validate: isUser }),
  login: (body) => httpRequest('/auth/login', { method: 'POST', body, validate: isLoginResponse }),
  async logout(token) {
    await httpRequest('/auth/logout', { method: 'POST', token });
  },
  getMe: (token) => httpRequest('/users/me', { token, validate: isProfile }),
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
