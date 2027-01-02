import { useState, type ReactNode } from 'react';
import { Eye, EyeOff, ImageOff, Trash2 } from 'lucide-react';
import { ProductSketch } from '../../components/common/ProductSketch';
import { Alert, Badge, Button, IconButton, Input, Modal, Spinner } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useForm } from '../../hooks/useForm';
import { useSessionAction } from '../../hooks/useSessionAction';
import { ApiError } from '../../services/api/ApiError';
import { CatalogConflict } from '../../services/adminValidation';
import type { AdminRequest } from '../../services/adminService';
import type { FieldError } from '../../types/api.types';
import styles from './Admin.module.css';

export function Loading({ error, retry }: { error?: Error; retry: () => void }) {
  if (!error) return <Spinner label="Загрузка данных каталога" />;
  return (
    <div className={styles.stack}>
      <Alert variant="error">
        {error instanceof ApiError ? error.message : 'Не удалось загрузить данные каталога.'}
      </Alert>
      <Button onClick={retry} variant="secondary">
        Повторить загрузку
      </Button>
    </div>
  );
}

export function Preview({ url, alt = '' }: { url?: string | null; alt?: string }) {
  const fallback = <ImageOff size={25} aria-label="Нет изображения" />;
  return (
    <div className={styles.preview}>
      {url ? <ProductSketch url={url} alt={alt} loading="lazy" fallback={fallback} /> : fallback}
    </div>
  );
}

export function Swatch({ hex }: { hex: string }) {
  return <span aria-hidden="true" className={styles.swatch} style={{ backgroundColor: hex }} />;
}

export function Visibility({ active }: { active: boolean }) {
  return <Badge variant={active ? 'success' : 'neutral'}>{active ? 'Активно' : 'Скрыто'}</Badge>;
}

export type RowAction = 'visibility' | 'remove';
export function RowActions({
  active,
  name,
  onAction,
}: {
  active: boolean;
  name: string;
  onAction: (action: RowAction) => void;
}) {
  const label = active ? 'Скрыть' : 'Показать';
  return (
    <>
      <IconButton
        title={label}
        label={label + ' «' + name + '»'}
        icon={active ? EyeOff : Eye}
        onClick={() => onAction('visibility')}
      />
      <IconButton
        title="Удалить"
        label={'Удалить «' + name + '»'}
        icon={Trash2}
        onClick={() => onAction('remove')}
      />
    </>
  );
}

export function Confirmation({
  title,
  children,
  onClose,
  onConfirm,
  action = 'Продолжить',
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  action?: string;
}) {
  return (
    <Modal title={title} open onClose={onClose}>
      <div className={styles.stack}>
        {children}
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {action}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function RowDialog({
  pending,
  problem,
  action,
  name,
  active,
  onClose,
  reload,
  save,
}: {
  pending?: boolean;
  problem?: string;
  action: RowAction;
  name: string;
  active: boolean;
  onClose: () => void;
  reload: () => void;
  save: (request: AdminRequest) => Promise<void>;
}) {
  const removing = action === 'remove';
  const label = removing ? 'Удалить' : active ? 'Скрыть' : 'Показать';
  return (
    <Modal open onClose={onClose} title={label + ' «' + name + '»?'}>
      {pending ? (
        <Spinner label="Проверка данных товара" />
      ) : problem ? (
        <div className={styles.stack}>
          <Alert variant="warning">{problem}</Alert>
          <Button onClick={reload}>Загрузить актуальные данные</Button>
        </div>
      ) : (
        <AdminForm
          read={() => undefined}
          submit={label}
          danger={removing || active}
          cancel={onClose}
          reload={reload}
          save={(_, request) => save(request)}
        >
          {() => (
            <p>
              {removing
                ? 'Это действие нельзя отменить. Используемую запись удалить нельзя.'
                : active
                  ? 'Связанные товары и конфигурации в корзинах могут стать недоступными. Все связи сохранятся.'
                  : 'Запись станет доступна покупателям, если выполнены остальные условия доступности.'}
            </p>
          )}
        </AdminForm>
      )}
    </Modal>
  );
}

type FormProps<T> = {
  read: (form: FormData) => T;
  validate?: (data: T) => FieldError[];
  save: (data: T, request: AdminRequest) => Promise<void>;
  children: (errors: Record<string, string>) => ReactNode;
  onEdit?: () => void;
  cancel?: () => void;
  reload: () => void;
  submit?: string;
  danger?: boolean;
  disabled?: boolean;
};
export function AdminForm<T = undefined>({
  read,
  validate,
  save,
  children,
  onEdit,
  cancel,
  reload,
  submit = 'Сохранить',
  danger,
  disabled,
}: FormProps<T>) {
  const { accessToken = '' } = useAuth();
  const run = useSessionAction(accessToken);
  const [confirm, setConfirm] = useState(false);
  const [conflict, setConflict] = useState('');
  const { error, errors, formProps, loading } = useForm(
    read,
    validate ?? (() => []),
    async (data) => {
      await run((signal) => save(data, { token: accessToken, signal }));
    },
    (cause) => {
      if (cause instanceof CatalogConflict) {
        setConflict(cause.message);
        return '';
      }
      if (
        cause instanceof ApiError &&
        cause.path === '/api/admin/uploads/images' &&
        cause.status === 500
      )
        return cause.message;
      if (
        cause instanceof ApiError &&
        cause.status > 0 &&
        cause.status < 500 &&
        cause.code !== 'INVALID_RESPONSE'
      )
        return cause.message;
      return 'Не удалось подтвердить сохранение. Проверьте данные перед повторной попыткой.';
    },
  );
  return (
    <form
      {...formProps}
      onSubmit={(event) => {
        if (disabled || conflict) event.preventDefault();
        else void formProps.onSubmit(event);
      }}
      onChange={onEdit}
      className={styles.stack}
    >
      <fieldset disabled={loading} className={styles.fields}>
        {children(errors)}
      </fieldset>
      {(conflict || error) && <Alert variant="error">{conflict || error}</Alert>}
      {conflict && (
        <Button variant="secondary" onClick={() => setConfirm(true)}>
          Загрузить актуальные данные
        </Button>
      )}
      {confirm && (
        <Confirmation
          title="Обновить данные?"
          action="Загрузить"
          onConfirm={reload}
          onClose={() => setConfirm(false)}
        >
          Несохранённые изменения на этой странице будут потеряны.
        </Confirmation>
      )}
      <div className={styles.actions}>
        <Button
          type="submit"
          loading={loading}
          variant={danger ? 'danger' : 'primary'}
          disabled={disabled || !!conflict}
        >
          {submit}
        </Button>
        {cancel && (
          <Button variant="secondary" disabled={loading} onClick={cancel}>
            Отмена
          </Button>
        )}
      </div>
    </form>
  );
}

export function PriceInput({
  initial,
  name = 'priceModifier',
  label = 'Надбавка, ₽',
  error,
  disabled,
}: {
  initial: number | string;
  name?: string;
  label?: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <Input
      label={label}
      name={name}
      defaultValue={initial}
      inputMode="decimal"
      error={error}
      disabled={disabled}
    />
  );
}
