const KEY_PREFIX = 'furniturestore:';

export const storageService = {
  read<T>(key: string, isValid: (value: unknown) => value is T): T | null {
    let raw: string | null;
    try {
      raw = localStorage.getItem(KEY_PREFIX + key);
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

  write<T>(key: string, value: T): void {
    try {
      localStorage.setItem(KEY_PREFIX + key, JSON.stringify(value));
    } catch (cause) {
      throw new Error('Не удалось сохранить данные в браузере.', { cause });
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(KEY_PREFIX + key);
    } catch (cause) {
      throw new Error('Не удалось удалить данные из браузера.', { cause });
    }
  },
};
