import { useAdminData, useDiscard } from '../../features/admin/useAdmin';
import { useCallback, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Alert, Button, Checkbox, IconButton, Input, Modal, Textarea } from '../../components/ui';
import { EmptyState } from '../../components/common/EmptyState';
import {
  AdminForm,
  Loading,
  Preview,
  RowActions,
  RowDialog,
  Swatch,
  Visibility,
  type RowAction,
} from '../../features/admin/AdminControls';
import { ImageInput } from '../../features/admin/ImageInput';
import { UnsavedChanges } from '../../features/profile/UnsavedChanges';
import { fieldText } from '../../hooks/useForm';
import { useAuth } from '../../hooks/useAuth';
import { PATHS } from '../../router/paths';
import {
  adminService,
  type Directory,
  type Entry,
  type EntryData,
} from '../../services/adminService';
import { entryErrors } from '../../services/adminValidation';
import { isHexColor } from '../../services/catalogValidation';
import styles from '../../features/admin/Admin.module.css';

const LABELS = {
  categories: ['Категории', 'Добавить категорию', 'Редактирование категории'],
  materials: ['Материалы', 'Добавить материал', 'Редактирование материала'],
  colors: ['Цвета', 'Добавить цвет', 'Редактирование цвета'],
};
type Dialog = { type: 'edit'; row?: Entry } | { type: RowAction; row: Entry };

function EntryEditor({
  kind,
  row,
  close,
  complete,
  reload,
}: {
  kind: Directory;
  row?: Entry;
  close: () => void;
  complete: () => void;
  reload: () => void;
}) {
  const [dirty, setDirty] = useState(false);
  const [active, setActive] = useState(row?.isActive ?? true);
  const [hex, setHex] = useState(row && 'hexCode' in row ? row.hexCode : '');
  const [image, setImage] = useState(row && 'imageUrl' in row ? row.imageUrl : null);
  const [file, setFile] = useState<File>();
  const [picked, setPicked] = useState(false);
  const { cancel, dialog } = useDiscard(dirty, close);
  function read(form: FormData): EntryData {
    const fields = { name: fieldText(form, 'name').trim(), isActive: active };
    if (kind === 'colors') return { ...fields, hexCode: hex.trim() };
    const description = fieldText(form, 'description').trim() || null;
    return kind === 'categories'
      ? { ...fields, description, imageUrl: image }
      : { ...fields, description };
  }
  return (
    <Modal title={LABELS[kind][row ? 2 : 1]} open onClose={cancel}>
      <UnsavedChanges dirty={dirty} message="Изменения записи будут потеряны." />
      <AdminForm
        read={read}
        validate={(data) => entryErrors(kind, data)}
        disabled={picked && !file}
        onEdit={() => setDirty(true)}
        cancel={cancel}
        reload={reload}
        save={async (data, request) => {
          await adminService.changeEntry(
            kind,
            { type: 'save', data, file, original: row },
            request,
          );
          complete();
        }}
      >
        {(errors) => (
          <>
            <Input
              label="Название"
              name="name"
              required
              defaultValue={row?.name}
              error={errors.name}
            />
            {kind === 'colors' ? (
              <Input
                name="hexCode"
                label="HEX-код"
                required
                value={hex}
                onChange={(event) => setHex(event.target.value)}
                placeholder="#305849"
                error={errors.hexCode}
                endAdornment={isHexColor(hex.trim()) ? <Swatch hex={hex.trim()} /> : undefined}
              />
            ) : (
              <Textarea
                label="Описание"
                name="description"
                rows={3}
                defaultValue={row && 'description' in row ? (row.description ?? '') : ''}
                error={errors.description}
              />
            )}
            {kind === 'categories' && (
              <>
                {image && !file && (
                  <div className={styles.inline}>
                    <Preview url={image} />
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setImage(null);
                        setDirty(true);
                      }}
                    >
                      Убрать обложку
                    </Button>
                  </div>
                )}
                <div
                  onChange={(event) => {
                    if (event.target instanceof HTMLInputElement)
                      setPicked(!!event.target.files?.length);
                  }}
                >
                  <ImageInput onFile={setFile} />
                </div>
              </>
            )}
            <Checkbox
              label="Доступно покупателям"
              name="isActive"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
            />
            {row?.isActive && !active && (
              <Alert variant="warning">
                Связанные товары и конфигурации в корзинах могут стать недоступными. Все связи
                сохранятся.
              </Alert>
            )}
          </>
        )}
      </AdminForm>
      {dialog}
    </Modal>
  );
}

function DirectoryList({ kind }: { kind: Directory }) {
  const { accessToken: token = '' } = useAuth();
  const request = useCallback(
    (signal: AbortSignal) => adminService.entries(kind, { token, signal }),
    [kind, token],
  );
  const { data, error, retry } = useAdminData(request);
  const [dialog, setDialog] = useState<Dialog>();
  const [notice, setNotice] = useState('');
  function close() {
    setDialog(undefined);
  }
  function reload() {
    close();
    retry();
  }
  function complete() {
    setNotice(dialog?.type === 'remove' ? 'Запись удалена.' : 'Изменения сохранены.');
    reload();
  }
  function open(next: Dialog) {
    setNotice('');
    setDialog(next);
  }
  const [title, add] = LABELS[kind];
  return (
    <div className={styles.stack}>
      <title>{title + ' — FurnitureStore'}</title>
      <div className={styles.heading}>
        <h1>{title}</h1>
        <Button onClick={() => open({ type: 'edit' })} disabled={!data}>
          <Plus size={18} aria-hidden="true" />
          {add}
        </Button>
      </div>
      {notice && <Alert variant="success">{notice}</Alert>}
      {!data ? (
        <Loading error={error} retry={retry} />
      ) : !data.length ? (
        <EmptyState title="Здесь пока нет записей" />
      ) : (
        <div className={styles.rows}>
          {data.map((row) => (
            <article className={styles.row} key={row.id}>
              {'imageUrl' in row && <Preview url={row.imageUrl} />}
              {'hexCode' in row && <Swatch hex={row.hexCode} />}
              <div className={styles.copy}>
                <strong>{row.name}</strong>
                <p>{'hexCode' in row ? row.hexCode : row.description}</p>
              </div>
              <Visibility active={row.isActive} />
              <div className={styles.icons}>
                <IconButton
                  title="Редактировать"
                  icon={Pencil}
                  label={'Редактировать «' + row.name + '»'}
                  onClick={() => open({ type: 'edit', row })}
                />
                <RowActions
                  name={row.name}
                  active={row.isActive}
                  onAction={(type) => open({ type, row })}
                />
              </div>
            </article>
          ))}
        </div>
      )}
      {dialog &&
        (dialog.type === 'edit' ? (
          <EntryEditor
            row={dialog.row}
            kind={kind}
            close={close}
            complete={complete}
            reload={reload}
          />
        ) : (
          <RowDialog
            action={dialog.type}
            name={dialog.row.name}
            active={dialog.row.isActive}
            onClose={close}
            reload={reload}
            save={async (req) => {
              const original = dialog.row;
              await adminService.changeEntry(
                kind,
                dialog.type === 'remove'
                  ? { type: 'remove', original }
                  : { type: 'visibility', original, isActive: !original.isActive },
                req,
              );
              complete();
            }}
          />
        ))}
    </div>
  );
}

export function DirectoryPage() {
  const { pathname } = useLocation();
  const kind = pathname.startsWith(PATHS.adminCategories)
    ? 'categories'
    : pathname.startsWith(PATHS.adminColors)
      ? 'colors'
      : 'materials';
  return <DirectoryList key={kind} kind={kind} />;
}
