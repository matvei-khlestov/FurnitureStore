import { useEffect, useState } from 'react';
import { productService } from '../../services/catalogServices';
import { useCatalogChanges } from '../../hooks/useCatalogChanges';
import type { Page } from '../../types/api.types';
import type { ProductQuery, ProductSummary } from '../../types/product.types';

interface Result {
  query: ProductQuery;
  page: Page<ProductSummary> | null;
}

export function useProducts(query: ProductQuery) {
  const [result, setResult] = useState<Result>();
  const [attempt, setAttempt] = useState(0);
  useCatalogChanges(() => setAttempt((value) => value + 1));

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    productService
      .getAll(query, signal)
      .then((page) => {
        if (!signal.aborted) setResult({ query, page });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ query, page: null });
      });
    return () => controller.abort();
  }, [query, attempt]);

  function retry() {
    setResult(undefined);
    setAttempt((value) => value + 1);
  }

  return { page: result?.query === query ? result.page : undefined, retry };
}
