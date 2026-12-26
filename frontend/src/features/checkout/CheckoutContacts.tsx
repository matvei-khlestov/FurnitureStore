import { Input } from '../../components/ui';
import type { UserContacts } from '../../types/user.types';

interface ContactProps {
  user: UserContacts;
  errors: Record<string, string>;
}

export function CheckoutContacts({ user, errors }: ContactProps) {
  return (
    <>
      <Input
        name="customerName"
        label="Имя и фамилия"
        autoComplete="name"
        defaultValue={user.firstName + ' ' + user.lastName}
        required
        error={errors.customerName}
      />
      <Input
        name="customerEmail"
        label="Электронная почта"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        defaultValue={user.email}
        required
        error={errors.customerEmail}
      />
      <Input
        name="customerPhone"
        label="Телефон"
        type="tel"
        autoComplete="tel"
        defaultValue={user.phone ?? ''}
        placeholder="+7 900 000-00-00"
        required
        error={errors.customerPhone}
      />
    </>
  );
}
