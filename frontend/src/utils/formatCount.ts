const PLURALS = new Intl.PluralRules('ru');

export function formatCount(count: number, one: string, few: string, many: string) {
  const form = PLURALS.select(count);
  return count + ' ' + (form === 'one' ? one : form === 'few' ? few : many);
}
