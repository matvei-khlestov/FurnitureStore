import { lazy, Suspense, useCallback, useMemo, useState, type ReactNode } from 'react';
import { useRequest } from '../../hooks/useRequest';
import { isStoredCatalogImage } from '../../services/catalogServices';
import { cachedSketch, loadSketch, type ProductFinish } from '../../services/productSketch';

const StoredImage = lazy(async () => ({ default: (await import('./StoredImage')).StoredImage }));

interface SketchProps extends ProductFinish {
  url: string;
  alt: string;
  loading?: 'lazy' | 'eager';
  fallback: ReactNode;
}

export function ProductSketch({ url, alt, color, material, loading, fallback }: SketchProps) {
  const [failed, setFailed] = useState<string>();
  const local = /^\/images\/products\/[a-z0-9-]+\.svg$/.test(url);
  const [visible, setVisible] = useState(false);
  const defer =
    local && loading === 'lazy' && !visible && typeof IntersectionObserver !== 'undefined';
  const observe = useCallback((node: HTMLSpanElement | null) => {
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { rootMargin: '600px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const cached = cachedSketch(url);
  const request = useCallback(() => loadSketch(url), [url]);
  const { data, error, loading: pending } = useRequest(local && !defer && !cached ? request : null);
  const sketch = cached ?? data;
  const src = useMemo(
    () => (sketch && !defer ? sketch({ color, material }) : url),
    [sketch, url, color, material, defer],
  );
  if (isStoredCatalogImage(url))
    return (
      <Suspense fallback={null}>
        <StoredImage key={url} source={url} alt={alt} fallback={fallback} />
      </Suspense>
    );
  if (error || failed === url) return fallback;
  if (defer) return <span ref={observe} aria-hidden="true" />;
  if (pending) return null;
  return (
    <img
      src={src}
      width="380"
      height="240"
      alt={alt}
      loading={local ? undefined : loading}
      onError={() => setFailed(url)}
    />
  );
}
