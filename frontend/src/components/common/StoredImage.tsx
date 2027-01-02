import { useEffect, useState, type ReactNode } from 'react';
import { acquireImage } from '../../services/storage/catalogImages';

export function StoredImage({
  source,
  alt,
  fallback,
}: {
  source: string;
  alt: string;
  fallback: ReactNode;
}) {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    const image = acquireImage(source);
    let active = true;
    void image.url.then(
      (value) => {
        if (active) setUrl(value);
      },
      () => {
        if (active) setUrl(null);
      },
    );
    return () => {
      active = false;
      image.release();
    };
  }, [source]);
  if (url === null) return fallback;
  return url ? (
    <img src={url} alt={alt} width="380" height="240" onError={() => setUrl(null)} />
  ) : null;
}
