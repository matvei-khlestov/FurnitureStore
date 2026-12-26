import { useState } from 'react';
import { Textarea } from '../../components/ui';
import { ADDRESS_LIMIT, COMMENT_LIMIT, lengthOf, addressError } from './validation';

interface TextProps {
  name: string;
  label: string;
  placeholder: string;
  error?: string;
  address?: string;
  onAddressChange?: (value: string) => void;
}

export function CheckoutText({
  name,
  label,
  placeholder,
  error,
  address,
  onAddressChange,
}: TextProps) {
  const [length, setLength] = useState(0);
  const isAddress = address !== undefined;
  const count = isAddress ? lengthOf(address) : length;
  const limit = isAddress ? ADDRESS_LIMIT : COMMENT_LIMIT;
  const issue = isAddress
    ? addressError(address)
    : count > limit
      ? 'Укажите не более 2 000 символов.'
      : undefined;
  const counter = count + ' / ' + limit;
  return (
    <Textarea
      rows={2}
      name={name}
      label={label}
      placeholder={placeholder}
      required={isAddress}
      autoComplete={isAddress ? 'street-address' : undefined}
      value={address}
      hint={counter}
      error={issue || error ? (issue || error) + ' · ' + counter : undefined}
      onChange={(event) => {
        if (onAddressChange) onAddressChange(event.target.value);
        else setLength(lengthOf(event.target.value));
      }}
    />
  );
}
