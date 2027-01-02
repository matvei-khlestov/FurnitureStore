const STORE = 'images';

async function transaction<T>(
  mode: IDBTransactionMode,
  request: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('furniturestore:catalog', 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = database.transaction(STORE, mode);
      const operation = request(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(operation.result);
      tx.onabort = () => reject(tx.error ?? operation.error);
    });
  } finally {
    database.close();
  }
}

export async function saveImage(file: File) {
  const key = 'idb:' + crypto.randomUUID();
  await transaction('readwrite', (store) => store.add(file.slice(0, file.size, file.type), key));
  return key;
}

export async function discardImage(key: string) {
  if (!key.startsWith('idb:')) return;
  try {
    await transaction('readwrite', (store) => store.delete(key));
  } catch (error) {
    // Cleanup failures must not turn a committed catalog change into a failed write.
    console.warn('Не удалось удалить неиспользуемое изображение из хранилища.', error);
  }
}

async function objectUrl(key: string) {
  const blob: unknown = await transaction('readonly', (store) => store.get(key));
  if (!(blob instanceof Blob)) throw new Error('Изображение недоступно.');
  return URL.createObjectURL(blob);
}

const active = new Map<string, { url: Promise<string>; users: number }>();
export function acquireImage(key: string) {
  const item = active.get(key) ?? { url: objectUrl(key), users: 0 };
  active.set(key, item);
  item.users++;
  return {
    url: item.url,
    release() {
      if (--item.users === 0) {
        active.delete(key);
        void item.url.then(
          (url) => URL.revokeObjectURL(url),
          () => undefined,
        );
      }
    },
  };
}
