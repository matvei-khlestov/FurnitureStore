import type { LoaderFunctionArgs } from 'react-router-dom';
import { categoryService, materialService, colorService } from '../../services/catalogServices';

export async function loadCatalogOptions({ request }: LoaderFunctionArgs) {
  const [categories, materials, colors] = await Promise.all([
    categoryService.getAll(request.signal),
    materialService.getAll(request.signal),
    colorService.getAll(request.signal),
  ]);
  return { categories, materials, colors };
}

export type CatalogOptions = Awaited<ReturnType<typeof loadCatalogOptions>>;
