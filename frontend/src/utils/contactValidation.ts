export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function emailError(email: string) {
  const value = normalizeEmail(email);
  if (!value) return 'Введите электронную почту.';
  if (
    value.length > 255 ||
    !/^[^\s@.]+(?:\.[^\s@.]+)*@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+$/u.test(value) ||
    /[@.]-|-(?:\.|$)/.test(value.slice(value.indexOf('@')))
  ) {
    return 'Укажите корректный адрес электронной почты.';
  }
}

export function phoneError(phone: string) {
  const value = phone.trim();
  if (!value) return 'Введите телефон.';
  if (
    value.length > 20 ||
    !/^\+?\d+(?:[ -]?\(\d+\))?(?:[ -]?\d)*$/.test(value) ||
    !/^\d{10,15}$/.test(value.replace(/\D/g, ''))
  ) {
    return 'Введите номер телефона, например +7 900 000-00-00.';
  }
}
