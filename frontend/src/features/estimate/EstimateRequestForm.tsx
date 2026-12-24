import { useId, useRef, useState } from 'react';
import { Paperclip, X } from 'lucide-react';
import { Alert, Button, IconButton, Input, Textarea } from '../../components/ui';
import { fieldText, useForm } from '../../hooks/useForm';
import { ApiError } from '../../services/api/ApiError';
import { estimateRequestService } from '../../services/estimateRequestService';
import type { EstimateRequest } from '../../types/order.types';
import type { UserContacts } from '../../types/user.types';
import { normalizeEmail } from '../../utils/contactValidation';
import { ACCEPT_ATTACHMENTS, attachmentError, validateEstimate } from './validation';
import styles from './EstimateRequestForm.module.css';

function readEstimate(form: FormData): EstimateRequest {
  return {
    customerName: fieldText(form, 'customerName').trim(),
    customerEmail: normalizeEmail(fieldText(form, 'customerEmail')),
    customerPhone: fieldText(form, 'customerPhone').trim(),
    description: fieldText(form, 'description').trim(),
  };
}

function estimateError(cause: unknown) {
  if (!(cause instanceof ApiError)) return 'Не удалось отправить запрос. Попробуйте ещё раз.';
  if (
    cause.status === 413 ||
    cause.status === 415 ||
    cause.code === 'FILE_TOO_LARGE' ||
    cause.code === 'INVALID_FILE_TYPE'
  ) {
    return [{ field: 'attachments', message: cause.message }];
  }
  return cause.message;
}

export function EstimateRequestForm({ user }: { user: UserContacts | null }) {
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [file, setFile] = useState<File>();
  const [message, setMessage] = useState('');
  const fileError = file && attachmentError(file)?.message;

  const { formProps, loading, errors, error, succeeded, clearFeedback } = useForm(
    readEstimate,
    (values) => {
      const issues = validateEstimate(values);
      if (fileError) issues.push({ field: 'attachments', message: fileError });
      return issues;
    },
    async (values) => {
      const result = await estimateRequestService.submit(values, file);
      setMessage(result.message);
      form.current?.reset();
      setFile(undefined);
    },
    estimateError,
  );

  function removeFile() {
    if (!input.current) return;
    input.current.value = '';
    input.current.focus();
    setFile(undefined);
    clearFeedback('attachments');
  }

  const issue = fileError || errors.attachments;
  return (
    <form {...formProps} ref={form} className={styles.form} aria-labelledby="estimate-title">
      <Input
        label="Имя"
        name="customerName"
        autoComplete="given-name"
        defaultValue={user?.firstName}
        required
        readOnly={loading}
        error={errors.customerName}
      />
      <Input
        label="Электронная почта"
        type="email"
        name="customerEmail"
        autoComplete="email"
        autoCapitalize="none"
        defaultValue={user?.email}
        required
        readOnly={loading}
        error={errors.customerEmail}
      />
      <Input
        label="Телефон"
        type="tel"
        name="customerPhone"
        autoComplete="tel"
        defaultValue={user?.phone ?? ''}
        placeholder="+7 900 000-00-00"
        required
        readOnly={loading}
        error={errors.customerPhone}
      />
      <Textarea
        label="Описание мебели"
        name="description"
        placeholder="Какая мебель нужна? Укажите размеры, материал и цвет, если уже выбрали."
        rows={3}
        required
        readOnly={loading}
        error={errors.description}
      />
      <div className={styles.attachment}>
        <div className={styles.fileRow}>
          <label className={styles.picker}>
            <Paperclip aria-hidden="true" size={19} />
            <span>{file ? file.name : 'Прикрепить эскиз или фото'}</span>
            <input
              ref={input}
              name="attachments"
              type="file"
              accept={ACCEPT_ATTACHMENTS}
              disabled={loading}
              aria-label={file ? 'Заменить файл ' + file.name : 'Прикрепить эскиз или фото'}
              aria-invalid={issue ? true : undefined}
              aria-describedby={hintId}
              onChange={(event) => {
                setFile(event.currentTarget.files?.[0]);
                clearFeedback('attachments');
              }}
            />
          </label>
          {file && (
            <IconButton icon={X} label="Удалить файл" onClick={removeFile} disabled={loading} />
          )}
        </div>
        {issue ? (
          <span id={hintId} role="alert" className={styles.error}>
            {issue}
          </span>
        ) : (
          <span id={hintId}>Необязательно. JPEG, PNG, WEBP или PDF до 10 МБ.</span>
        )}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <Button type="submit" loading={loading}>
        {loading ? 'Отправляем…' : 'Отправить на расчёт'}
      </Button>
      {succeeded && (
        <Alert variant="success" tabIndex={-1} ref={(notice) => notice?.focus()}>
          {message}
        </Alert>
      )}
    </form>
  );
}
