// Monetary operations use safe integer kopecks, including intermediate totals.
export function kopecks(amount: number) {
  const value = Math.round(amount * 100);
  if (!Number.isSafeInteger(value)) throw new RangeError('Недопустимая сумма.');
  return value;
}

export function rubles(value: number) {
  if (!Number.isSafeInteger(value) || value < 0 || kopecks(value / 100) !== value)
    throw new RangeError('Сумма выходит за допустимые пределы.');
  return value / 100;
}
