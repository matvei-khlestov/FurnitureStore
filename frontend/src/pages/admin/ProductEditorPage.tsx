import { useAdminData, useDiscard } from '../../features/admin/useAdmin';
import { useCallback, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, generatePath, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Modal } from '../../components/ui';
import { Loading, AdminForm, Visibility } from '../../features/admin/AdminControls';
import {
  ProductFields,
  ProductOptions,
  type SectionProps,
} from '../../features/admin/ProductFields';
import { ProductImages } from '../../features/admin/ProductImages';
import { ProductParameters } from '../../features/admin/ProductParameters';
import { UnsavedChanges } from '../../features/profile/UnsavedChanges';
import { useAuth } from '../../hooks/useAuth';
import { PATHS } from '../../router/paths';
import {
  adminService,
  loadDirectories,
  type AdminRequest,
  type Directories,
  type ProductChange,
} from '../../services/adminService';
import { publicationIssue } from '../../services/adminValidation';
import type { Product } from '../../types/product.types';
import styles from '../../features/admin/Admin.module.css';

const SECTIONS = {
  details: 'Характеристики',
  images: 'Изображения',
  materials: 'Материалы',
  colors: 'Цвета',
  parameters: 'Параметры',
};
type Section = keyof typeof SECTIONS;
const SECTION_KEYS = Object.keys(SECTIONS) as Section[];
const UNSAVED = 'Несохранённые изменения товара будут потеряны.';

function CreateProduct({ directories, reload }: { directories: Directories; reload: () => void }) {
  const [dirty, setDirty] = useState(false);
  const [id, setId] = useState('');
  const navigate = useNavigate();
  return (
    <>
      <title>Добавить товар — FurnitureStore</title>
      <h1>Добавить товар</h1>
      <UnsavedChanges dirty={dirty && !id} message={UNSAVED} />
      {id ? (
        <Navigate replace to={generatePath(PATHS.adminEditProduct, { productId: id })} />
      ) : (
        <div className={styles.panel}>
          <ProductFields
            directories={directories}
            onEdit={() => setDirty(true)}
            reload={reload}
            cancel={() => void navigate(PATHS.adminProducts)}
            save={async (data, request) => setId((await adminService.create(data, request)).id)}
          />
        </div>
      )}
    </>
  );
}

function Editor({
  initial,
  directories,
  reload,
}: {
  initial: Product;
  directories: Directories;
  reload: () => void;
}) {
  const [product, setProduct] = useState(initial);
  const [section, setSection] = useState<Section>('details');
  const [dirty, setDirty] = useState<Partial<Record<Section, boolean>>>({});
  const [versions, setVersions] = useState<Partial<Record<Section, number>>>({});
  const [notice, setNotice] = useState('');
  const [visibility, setVisibility] = useState(false);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const unsaved = Object.values(dirty).some(Boolean);
  const issue = publicationIssue(product, directories);
  const toggle = product.isActive ? 'Скрыть товар' : 'Опубликовать';
  function reset() {
    setDirty((current) => ({ ...current, [section]: false }));
    setVersions((current) => ({ ...current, [section]: (current[section] ?? 0) + 1 }));
  }
  const { cancel, dialog } = useDiscard(!!dirty[section], reset);
  async function save(change: ProductChange, request: AdminRequest) {
    if (saving.current) throw new Error('Сохранение уже выполняется.');
    saving.current = true;
    setBusy(true);
    setNotice('');
    try {
      const updated = await adminService.change(product, change, request);
      request.signal?.throwIfAborted();
      setProduct(updated);
      setVisibility(false);
      if (change.type === 'visibility')
        setNotice(updated.isActive ? 'Товар опубликован.' : 'Товар скрыт.');
      else {
        reset();
        setNotice('Изменения в разделе «' + SECTIONS[section] + '» сохранены.');
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <title>{product.name + ' — FurnitureStore'}</title>
      <UnsavedChanges dirty={unsaved || busy} message={UNSAVED} />
      <div className={styles.heading}>
        <div className={styles.inline}>
          <h1>{product.name}</h1>
          <Visibility active={product.isActive} />
        </div>
        <Button
          disabled={busy || unsaved || (!product.isActive && !!issue)}
          variant={product.isActive ? 'secondary' : 'primary'}
          onClick={() => setVisibility(true)}
        >
          {product.isActive ? (
            <EyeOff size={19} aria-hidden="true" />
          ) : (
            <Eye size={19} aria-hidden="true" />
          )}
          {toggle}
        </Button>
      </div>
      {notice && <Alert variant="success">{notice}</Alert>}
      {issue && (
        <Alert variant={product.isActive ? 'warning' : 'info'}>
          {product.isActive
            ? 'Товар недоступен покупателям. '
            : 'Для публикации осталось выполнить настройку. '}
          {issue}
        </Alert>
      )}
      {unsaved && (
        <p>Сохраните или отмените изменения в отмеченных разделах перед сменой доступности.</p>
      )}
      <div className={styles.tabs} role="group" aria-label="Разделы товара">
        {SECTION_KEYS.map((key) => (
          <Button
            key={key}
            variant="ghost"
            aria-pressed={section === key}
            disabled={busy}
            onClick={() => {
              setSection(key);
              setNotice('');
            }}
          >
            {SECTIONS[key]}
            {dirty[key] ? ' •' : ''}
          </Button>
        ))}
      </div>
      {SECTION_KEYS.map((key) => {
        const props: SectionProps = {
          product,
          save,
          reload,
          onEdit: () => {
            setNotice('');
            setDirty((current) => ({ ...current, [key]: true }));
          },
          reset: cancel,
        };
        return (
          <section
            className={styles.panel}
            key={key + '-' + (versions[key] ?? 0)}
            hidden={section !== key}
          >
            <h2>{SECTIONS[key]}</h2>
            {key === 'details' ? (
              <ProductFields
                {...props}
                directories={directories}
                cancel={cancel}
                save={(data, request) => save({ type: 'details', data }, request)}
              />
            ) : key === 'images' ? (
              <ProductImages {...props} />
            ) : key === 'parameters' ? (
              <ProductParameters {...props} reset={reset} />
            ) : (
              <ProductOptions {...props} directories={directories} kind={key} />
            )}
          </section>
        );
      })}
      {dialog}
      {visibility && (
        <Modal open title={toggle + '?'} onClose={() => setVisibility(false)}>
          <AdminForm
            read={() => undefined}
            reload={reload}
            cancel={() => setVisibility(false)}
            submit={toggle}
            danger={product.isActive}
            save={(_, request) =>
              save({ type: 'visibility', isActive: !product.isActive }, request)
            }
          >
            {() => (
              <p>
                {product.isActive
                  ? 'Товар станет недоступен покупателям. Связи и сохранённые конфигурации останутся.'
                  : 'Товар появится в каталоге магазина.'}
              </p>
            )}
          </AdminForm>
        </Modal>
      )}
    </>
  );
}

export function ProductEditorPage() {
  const { productId } = useParams();
  const { accessToken: token = '' } = useAuth();
  const request = useCallback(
    async (signal: AbortSignal) => {
      const req = { token, signal };
      const [directories, product] = await Promise.all([
        loadDirectories(req),
        productId ? adminService.product(productId, req) : undefined,
      ]);
      return { directories, product };
    },
    [token, productId],
  );
  const { data, error, retry } = useAdminData(request);
  return (
    <div className={styles.stack}>
      <Link to={PATHS.adminProducts} className={styles.inline}>
        <ArrowLeft size={17} aria-hidden="true" />К списку товаров
      </Link>
      {!data ? (
        <Loading error={error} retry={retry} />
      ) : data.product ? (
        <Editor
          key={data.product.id}
          initial={data.product}
          directories={data.directories}
          reload={retry}
        />
      ) : (
        <CreateProduct directories={data.directories} reload={retry} />
      )}
    </div>
  );
}
