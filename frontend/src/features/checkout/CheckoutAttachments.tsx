import { useId, useRef } from 'react';
import { X } from 'lucide-react';
import { AttachmentPicker } from '../../components/common/AttachmentPicker';
import { IconButton } from '../../components/ui';
import { orderFileError } from './validation';
import styles from './CheckoutAttachments.module.css';

export interface SelectedFile {
  id: number;
  file: File;
}

interface AttachmentsProps {
  name: string;
  label: string;
  files: SelectedFile[];
  onChange(files: SelectedFile[]): void;
  error?: string;
}

const sizeFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

function fileSize(bytes: number) {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return sizeFormat.format(bytes / 1024) + ' КБ';
  return sizeFormat.format(bytes / 1024 / 1024) + ' МБ';
}

export function CheckoutAttachments({ name, label, files, onChange, error }: AttachmentsProps) {
  const hint = useId();
  const input = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const invalid = files.find(({ file }) => orderFileError(file));
  const issue = invalid ? orderFileError(invalid.file) : error;

  return (
    <div className={styles.attachments}>
      <AttachmentPicker
        compact
        label="Прикрепить файлы"
        ref={input}
        name={name}
        multiple
        aria-label={label}
        aria-invalid={issue ? true : undefined}
        aria-describedby={hint}
        onChange={(event) => {
          const added = Array.from(event.currentTarget.files ?? [], (file) => ({
            id: ++nextId.current,
            file,
          }));
          if (added.length) onChange([...files, ...added]);
          event.currentTarget.value = '';
        }}
      />
      {files.length > 0 && (
        <ul>
          {files.map(({ id, file }) => (
            <li key={id}>
              <span className={orderFileError(file) ? styles.error : undefined}>
                {file.name} · {fileSize(file.size)}
              </span>
              <IconButton
                label={'Удалить файл ' + file.name}
                icon={X}
                onClick={() => {
                  onChange(files.filter((entry) => entry.id !== id));
                  input.current?.focus();
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <span
        id={hint}
        role={issue ? 'alert' : undefined}
        className={issue ? styles.error : undefined}
      >
        {issue ?? 'JPEG, PNG, WebP или PDF до 10 МБ на файл.'}
      </span>
    </div>
  );
}
