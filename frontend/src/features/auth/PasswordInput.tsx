import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { IconButton, Input } from '../../components/ui';

interface PasswordInputProps {
  name?: 'password' | 'confirmPassword' | 'currentPassword' | 'newPassword';
  label?: string;
  error?: string;
  current?: boolean;
  hint?: string;
}

export function PasswordInput({
  name = 'password',
  label = 'Пароль',
  error,
  current,
  hint,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      label={label}
      name={name}
      type={visible ? 'text' : 'password'}
      required
      autoComplete={current ? 'current-password' : 'new-password'}
      hint={hint}
      error={error}
      endAdornment={
        <IconButton
          icon={visible ? EyeOff : Eye}
          label={(visible ? 'Скрыть ' : 'Показать ') + label.toLowerCase()}
          onClick={() => setVisible(!visible)}
        />
      }
    />
  );
}
