import type { ComponentProps } from 'react';
import { Paperclip } from 'lucide-react';
import { ACCEPT_ATTACHMENTS } from '../../utils/attachmentValidation';
import styles from './AttachmentPicker.module.css';

interface PickerProps extends Omit<ComponentProps<'input'>, 'type' | 'accept' | 'children'> {
  label: string;
  compact?: boolean;
}

export function AttachmentPicker({ label, compact, ...props }: PickerProps) {
  return (
    <label className={compact ? styles.picker + ' ' + styles.compact : styles.picker}>
      <Paperclip aria-hidden="true" size={compact ? 17 : 19} />
      <span>{label}</span>
      <input {...props} type="file" accept={ACCEPT_ATTACHMENTS} />
    </label>
  );
}
