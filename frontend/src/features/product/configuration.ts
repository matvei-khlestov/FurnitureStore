import type { Product, ProductConfiguration } from '../../types/product.types';
import { isRow } from '../../services/validation';
import { isId, isQuantity } from '../../services/cartValidation';

export function selectedOption<T extends { id: string; priceModifier: number }>(
  options: T[],
  id?: string | null,
) {
  return (
    options.find((item) => item.id === id) ??
    options.find((item) => item.priceModifier === 0) ??
    options[0]
  );
}

export function parameterChoices(product: Product, ids?: string[]) {
  return Object.fromEntries(
    product.parameters.map((param) => [
      param.id,
      param.values.find((value) => (ids ? ids.includes(value.id) : value.isDefault))?.id ?? '',
    ]),
  );
}

export function defaultConfiguration(
  product: Product,
  materialId?: string,
  colorId?: string,
): ProductConfiguration | null {
  const material = selectedOption(product.materials, materialId);
  const color = selectedOption(product.colors, colorId);
  const choices = parameterChoices(product);
  if (
    !material ||
    !color ||
    (materialId && materialId !== material.id) ||
    (colorId && colorId !== color.id) ||
    product.parameters.some((p) => p.isRequired && !choices[p.id])
  )
    return null;
  return {
    materialId: material.id,
    colorId: color.id,
    parameterValueIds: Object.values(choices).filter(Boolean),
    quantity: 1,
  };
}

// Only copy selection IDs and quantity across navigation, never prices or customer data.
export function readSelection(state: unknown): ProductConfiguration | undefined {
  if (!isRow(state) || !isRow(state.selection)) return;
  const { materialId, colorId, parameterValueIds, quantity } = state.selection;
  if (
    isId(materialId) &&
    isId(colorId) &&
    Array.isArray(parameterValueIds) &&
    parameterValueIds.every(isId) &&
    isQuantity(quantity)
  )
    return { materialId, colorId, parameterValueIds, quantity };
}
