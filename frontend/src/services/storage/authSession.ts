import { USE_MOCK_API } from '../../config/env';
import { isRow } from '../validation';
import { storageService } from './storageService';

const KEY = 'mock:session';

export interface Session {
  accessToken: string;
  expiresAt: number;
}

function isSession(value: unknown): value is Session {
  return (
    isRow(value) &&
    typeof value.accessToken === 'string' &&
    value.accessToken.startsWith('mock-session-') &&
    Number.isSafeInteger(value.expiresAt)
  );
}

export const authSession = {
  canRemember: USE_MOCK_API,
  read() {
    if (!USE_MOCK_API) return null;
    const saved =
      storageService.read(KEY, isSession, 'session') ?? storageService.read(KEY, isSession);
    if (saved && saved.expiresAt > Date.now()) return saved;
    if (saved) authSession.clear(saved.accessToken);
    return null;
  },
  save(session: Session, remember: boolean) {
    if (!USE_MOCK_API) return;
    storageService.remove(KEY, remember ? 'session' : 'local');
    storageService.write(KEY, session, remember ? 'local' : 'session');
  },
  clear(accessToken: string) {
    if (!USE_MOCK_API) return;
    for (const scope of ['session', 'local'] as const) {
      if (storageService.read(KEY, isSession, scope)?.accessToken === accessToken) {
        storageService.remove(KEY, scope);
      }
    }
  },
};
