const KEY_PREFIX = 'furniturestore:';

type Scope = 'local' | 'session';

function getStorage(scope: Scope) {
  return scope === 'session' ? sessionStorage : localStorage;
}

export const storageService = {
  read<T>(key: string, isValid: (value: unknown) => value is T, scope: Scope = 'local'): T | null {
    let raw: string | null;
    try {
      raw = getStorage(scope).getItem(KEY_PREFIX + key);
    } catch (cause) {
      throw new Error('Не удалось прочитать данные в браузере.', { cause });
    }
    if (raw === null) return null;

    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch (cause) {
      if (cause instanceof SyntaxError) return null;
      throw cause;
    }
    return isValid(value) ? value : null;
  },

  write<T>(key: string, value: T, scope: Scope = 'local'): void {
    try {
      getStorage(scope).setItem(KEY_PREFIX + key, JSON.stringify(value));
    } catch (cause) {
      throw new Error('Не удалось сохранить данные в браузере.', { cause });
    }
  },

  remove(key: string, scope: Scope = 'local'): void {
    try {
      getStorage(scope).removeItem(KEY_PREFIX + key);
    } catch (cause) {
      throw new Error('Не удалось удалить данные из браузера.', { cause });
    }
  },
};
