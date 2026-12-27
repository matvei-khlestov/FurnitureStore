const KEY_PREFIX = 'furniturestore:';

type Scope = 'local' | 'session';

function getStorage(scope: Scope) {
  return scope === 'session' ? sessionStorage : localStorage;
}

function parse<T>(raw: string | null, isValid: (value: unknown) => value is T): T | null {
  if (raw === null) return null;

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch (cause) {
    if (cause instanceof SyntaxError) return null;
    throw cause;
  }
  return isValid(value) ? value : null;
}

export const storageService = {
  watch<T>(
    key: string,
    isValid: (value: unknown) => value is T,
    onChange: (previous: T | null, current: T | null) => void,
  ) {
    function handle(event: StorageEvent) {
      if (event.key === KEY_PREFIX + key)
        onChange(parse(event.oldValue, isValid), parse(event.newValue, isValid));
    }
    window.addEventListener('storage', handle);
    return () => window.removeEventListener('storage', handle);
  },

  read<T>(key: string, isValid: (value: unknown) => value is T, scope: Scope = 'local'): T | null {
    let raw: string | null;
    try {
      raw = getStorage(scope).getItem(KEY_PREFIX + key);
    } catch (cause) {
      throw new Error('Не удалось прочитать данные в браузере.', { cause });
    }
    return parse(raw, isValid);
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
