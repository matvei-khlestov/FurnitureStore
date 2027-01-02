import { useState } from 'react';
import { Alert, Checkbox, Input, Select, Textarea } from '../../components/ui';
import { fieldText } from '../../hooks/useForm';
import type { Product } from '../../types/product.types';
import type {
  AdminRequest,
  Directories,
  ProductChange,
  ProductData,
} from '../../services/adminService';
import {
  AMOUNT_ERROR,
  parseAmount,
  productErrors,
  validAmount,
} from '../../services/adminValidation';
import { AdminForm, PriceInput, Swatch } from './AdminControls';
import styles from './Admin.module.css';

export interface SectionProps {
  product: Product;
  save: (change: ProductChange, request: AdminRequest) => Promise<void>;
  onEdit: () => void;
  reset: () => void;
  reload: () => void;
}

interface DetailsProps {
  product?: Product;
  directories: Directories;
  save: (data: ProductData, request: AdminRequest) => Promise<void>;
  onEdit: () => void;
  cancel: () => void;
  reload: () => void;
}

export function ProductFields({
  product,
  directories,
  save,
  onEdit,
  cancel,
  reload,
}: DetailsProps) {
  function read(form: FormData): ProductData {
    return {
      name: fieldText(form, 'name').trim(),
      categoryId: fieldText(form, 'categoryId'),
      basePrice: parseAmount(fieldText(form, 'basePrice')),
      warranty: fieldText(form, 'warranty').trim() || null,
      description: fieldText(form, 'description').trim() || null,
      isActive: product?.isActive ?? false,
    };
  }
  return (
    <AdminForm
      read={read}
      validate={productErrors}
      onEdit={onEdit}
      save={save}
      cancel={cancel}
      reload={reload}
      submit={product ? 'Сохранить характеристики' : 'Создать скрытый товар'}
    >
      {(errors) => (
        <>
          <Input
            name="name"
            label="Название товара"
            required
            defaultValue={product?.name}
            error={errors.name}
          />
          <div className={styles.columns}>
            <Select
              name="categoryId"
              label="Категория"
              required
              defaultValue={product?.categoryId ?? ''}
              error={errors.categoryId}
            >
              <option value="">Выберите категорию</option>
              {directories.categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.isActive ? '' : ' (скрыто)'}
                </option>
              ))}
            </Select>
            <PriceInput
              name="basePrice"
              label="Базовая стоимость, ₽"
              initial={product?.basePrice ?? ''}
              error={errors.basePrice}
            />
          </div>
          <Textarea
            name="description"
            label="Описание"
            defaultValue={product?.description ?? ''}
            error={errors.description}
          />
          <Input
            name="warranty"
            label="Гарантия"
            defaultValue={product?.warranty ?? ''}
            error={errors.warranty}
          />
          {!product && (
            <Alert>
              Товар будет скрыт. После создания настройте материалы, цвета, параметры и изображения,
              затем опубликуйте товар.
            </Alert>
          )}
        </>
      )}
    </AdminForm>
  );
}

export function ProductOptions({
  kind,
  directories,
  product,
  save,
  onEdit,
  reset,
  reload,
}: SectionProps & { kind: 'materials' | 'colors'; directories: Directories }) {
  const [selected, setSelected] = useState(() => new Set(product[kind].map((row) => row.id)));
  const entries = directories[kind];
  if (!entries.length) return <Alert>Сначала добавьте записи в справочник.</Alert>;
  return (
    <AdminForm
      onEdit={onEdit}
      cancel={reset}
      reload={reload}
      submit={kind === 'colors' ? 'Сохранить цвета' : 'Сохранить материалы'}
      read={(form) =>
        entries
          .filter((item) => selected.has(item.id))
          .map(({ id }) => ({ id, priceModifier: parseAmount(fieldText(form, 'price-' + id)) }))
      }
      validate={(links) =>
        links
          .filter((link) => !validAmount(link.priceModifier))
          .map((link) => ({ field: 'price-' + link.id, message: AMOUNT_ERROR }))
      }
      save={(links, request) =>
        save(
          kind === 'colors'
            ? {
                type: kind,
                colors: links.map((link) => ({
                  colorId: link.id,
                  priceModifier: link.priceModifier,
                })),
              }
            : {
                type: kind,
                materials: links.map((link) => ({
                  materialId: link.id,
                  priceModifier: link.priceModifier,
                })),
              },
          request,
        )
      }
    >
      {(errors) => (
        <>
          <p>
            Отметьте доступные варианты. Укажите надбавку в рублях или скидку со знаком минус.
            Снятие отметки может сделать сохранённую конфигурацию корзины недоступной.
          </p>
          {entries.map((item) => {
            const linked = product[kind].find((entry) => entry.id === item.id);
            const field = 'price-' + item.id;
            return (
              <div key={item.id} className={styles.option}>
                <Checkbox
                  name={'option-' + item.id}
                  checked={selected.has(item.id)}
                  disabled={!item.isActive && !linked}
                  label={
                    <span className={styles.inline}>
                      {'hexCode' in item && <Swatch hex={item.hexCode} />}
                      {item.name}
                      {!item.isActive && ' (скрыто)'}
                    </span>
                  }
                  onChange={(event) => {
                    const next = new Set(selected);
                    if (event.target.checked) next.add(item.id);
                    else next.delete(item.id);
                    setSelected(next);
                  }}
                />
                <PriceInput
                  name={field}
                  disabled={!selected.has(item.id)}
                  initial={linked?.priceModifier ?? 0}
                  error={errors[field]}
                />
              </div>
            );
          })}
        </>
      )}
    </AdminForm>
  );
}
