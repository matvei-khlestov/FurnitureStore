import { kopecks } from '../../utils/money';
import type { Product, ProductConfiguration, ProductPrice } from '../../types/product.types';
import { ApiError } from '../api/ApiError';

export function calculateProductPrice(
  product: Product,
  { materialId, colorId, parameterValueIds, quantity }: ProductConfiguration,
): ProductPrice {
  function invalid(code: string, message: string) {
    return new ApiError({
      path: '/api/products/' + product.id + '/calculate-price',
      status: 422,
      code,
      message,
    });
  }

  if (!Number.isSafeInteger(quantity) || quantity <= 0)
    throw invalid('INVALID_QUANTITY', 'Укажите целое количество больше нуля.');
  const material = product.materials.find((entry) => entry.id === materialId);
  if (!material) throw invalid('INVALID_MATERIAL', 'Материал недоступен для этого изделия.');
  const color = product.colors.find((entry) => entry.id === colorId);
  if (!color) throw invalid('INVALID_COLOR', 'Цвет недоступен для этого изделия.');

  if (!Array.isArray(parameterValueIds))
    throw invalid('INVALID_PARAMETER', 'Проверьте выбранные значения параметров.');
  const selected = new Set(parameterValueIds);
  if (selected.size !== parameterValueIds.length)
    throw invalid('INVALID_PARAMETER', 'Проверьте выбранные значения параметров.');

  // Input amounts are numeric(12,2). All additions and multiplication use integer kopecks.
  function checkedAmount(amount: number) {
    try {
      return kopecks(amount);
    } catch {
      throw invalid('INVALID_PRICE', 'Недопустимая сумма.');
    }
  }

  let parameters = 0;
  for (const parameter of product.parameters) {
    const values = parameter.values.filter(({ id }) => selected.has(id));
    if (values.length > 1)
      throw invalid('INVALID_PARAMETER', 'Выберите только одно значение каждого параметра.');
    const option = values[0];
    if (option) {
      selected.delete(option.id);
      parameters += checkedAmount(option.priceModifier);
    } else if (parameter.isRequired) {
      throw invalid(
        'REQUIRED_PARAMETER_MISSING',
        'Выберите значение параметра «' + parameter.name + '».',
      );
    }
  }
  if (selected.size) throw invalid('INVALID_PARAMETER', 'Значение не относится к этому изделию.');
  const unit =
    checkedAmount(product.basePrice) +
    checkedAmount(material.priceModifier) +
    checkedAmount(color.priceModifier) +
    parameters;
  const total = unit * quantity;
  if (
    unit < 0 ||
    ![parameters, unit, total].every(
      (value) => Number.isSafeInteger(value) && checkedAmount(value / 100) === value,
    )
  ) {
    throw invalid(
      'INVALID_PRICE',
      'Проверьте конфигурацию и количество изделий. Сумма выходит за допустимые пределы.',
    );
  }
  return {
    productId: product.id,
    basePrice: product.basePrice,
    materialPriceModifier: material.priceModifier,
    colorPriceModifier: color.priceModifier,
    parametersPriceModifier: parameters / 100,
    unitPrice: unit / 100,
    quantity,
    totalPrice: total / 100,
  };
}
