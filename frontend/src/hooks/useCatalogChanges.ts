import { useEffect, useEffectEvent } from 'react';
import { watchCatalog, type CatalogListener } from '../services/catalogServices';

export function useCatalogChanges(refresh: CatalogListener, enabled = true) {
  const onChange = useEffectEvent(refresh);
  useEffect(() => {
    if (enabled) return watchCatalog?.((changed) => onChange(changed));
  }, [enabled]);
}
