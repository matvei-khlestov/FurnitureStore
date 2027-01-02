import { useDiscard } from './useAdmin';
import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Checkbox, IconButton, Input, Modal } from '../../components/ui';
import { fieldText } from '../../hooks/useForm';
import type { ProductParameter, ParameterValue } from '../../types/product.types';
import { parameterErrors, parseAmount, valueErrors } from '../../services/adminValidation';
import { formatPrice } from '../../utils/formatPrice';
import type { SectionProps } from './ProductFields';
import { AdminForm, PriceInput } from './AdminControls';
import styles from './Admin.module.css';

type Target =
  | { type: 'parameter'; parameter?: ProductParameter }
  | { type: 'value'; parameter: ProductParameter; value?: ParameterValue }
  | { type: 'remove'; parameter: ProductParameter; value?: ParameterValue };

export function ProductParameters({ product, save, onEdit, reset, reload }: SectionProps) {
  const [target, setTarget] = useState<Target>();
  const [dirty, setDirty] = useState(false);
  function edit() {
    setDirty(true);
    onEdit();
  }
  const { cancel, dialog } = useDiscard(dirty, reset);
  return (
    <>
      <div className={styles.heading}>
        <p>
          {product.parameters.length
            ? 'Настройте единицы измерения и варианты выбора.'
            : 'Параметров пока нет.'}
        </p>
        <Button variant="secondary" onClick={() => setTarget({ type: 'parameter' })}>
          <Plus size={18} aria-hidden="true" />
          Добавить параметр
        </Button>
      </div>
      {product.parameters.map((parameter) => (
        <section key={parameter.id} className={styles.panel}>
          <div className={styles.heading}>
            <div className={styles.inline}>
              <h3>
                {parameter.name}
                {parameter.unit ? ', ' + parameter.unit : ''}
              </h3>
              <Badge>{parameter.isRequired ? 'Обязательный' : 'Необязательный'}</Badge>
            </div>
            <div className={styles.icons}>
              <IconButton
                label={'Редактировать параметр ' + parameter.name}
                title="Редактировать"
                icon={Pencil}
                onClick={() => setTarget({ type: 'parameter', parameter })}
              />
              <IconButton
                label={'Удалить параметр ' + parameter.name}
                title="Удалить"
                icon={Trash2}
                onClick={() => setTarget({ type: 'remove', parameter })}
              />
            </div>
          </div>
          {!parameter.values.length ? (
            <p>Значений пока нет.</p>
          ) : (
            <div className={styles.rows}>
              {parameter.values.map((value) => (
                <div key={value.id} className={styles.row}>
                  <div className={styles.copy}>
                    <div className={styles.inline}>
                      {value.value} {parameter.unit}
                      {value.isDefault && <Badge variant="success">По умолчанию</Badge>}
                    </div>
                  </div>
                  <span>
                    {value.priceModifier > 0 ? '+' : ''}
                    {formatPrice(value.priceModifier)}
                  </span>
                  <div className={styles.icons}>
                    <IconButton
                      label={'Редактировать значение ' + value.value}
                      title="Редактировать"
                      icon={Pencil}
                      onClick={() => setTarget({ type: 'value', parameter, value })}
                    />
                    <IconButton
                      label={'Удалить значение ' + value.value}
                      title="Удалить"
                      icon={Trash2}
                      onClick={() => setTarget({ type: 'remove', parameter, value })}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div>
            <Button variant="ghost" onClick={() => setTarget({ type: 'value', parameter })}>
              <Plus size={18} aria-hidden="true" />
              Добавить значение
            </Button>
          </div>
        </section>
      ))}
      {target?.type === 'parameter' && (
        <Modal
          open
          title={target.parameter ? 'Редактирование параметра' : 'Новый параметр'}
          onClose={cancel}
        >
          <AdminForm
            onEdit={edit}
            cancel={cancel}
            reload={reload}
            read={(form) => ({
              name: fieldText(form, 'name').trim(),
              unit: fieldText(form, 'unit').trim() || null,
              isRequired: form.has('isRequired'),
            })}
            validate={(data) => parameterErrors(data, product.parameters, target.parameter?.id)}
            save={(data, request) =>
              save({ type: 'parameter', id: target.parameter?.id, data }, request)
            }
          >
            {(errors) => (
              <>
                <Input
                  name="name"
                  label="Название"
                  required
                  defaultValue={target.parameter?.name}
                  error={errors.name}
                />
                <Input
                  name="unit"
                  label="Единица измерения"
                  placeholder="Например, см"
                  defaultValue={target.parameter?.unit ?? ''}
                  error={errors.unit}
                />
                <Checkbox
                  name="isRequired"
                  label="Обязательный параметр"
                  defaultChecked={target.parameter?.isRequired ?? !product.isActive}
                />
                {product.isActive && (
                  <p>
                    Для обязательного параметра нужно хотя бы одно значение. Сначала добавьте
                    варианты или скройте товар.
                  </p>
                )}
              </>
            )}
          </AdminForm>
        </Modal>
      )}
      {target?.type === 'value' && (
        <Modal
          open
          title={target.value ? 'Редактирование значения' : 'Новое значение'}
          onClose={cancel}
        >
          <AdminForm
            onEdit={edit}
            cancel={cancel}
            reload={reload}
            read={(form) => ({
              value: fieldText(form, 'value').trim(),
              priceModifier: parseAmount(fieldText(form, 'priceModifier')),
              isDefault: form.has('isDefault'),
            })}
            validate={(data) => valueErrors(data, target.parameter, target.value?.id)}
            save={(data, request) =>
              save(
                { type: 'value', parameterId: target.parameter.id, id: target.value?.id, data },
                request,
              )
            }
          >
            {(errors) => (
              <>
                <Input
                  name="value"
                  label={'Значение для «' + target.parameter.name + '»'}
                  required
                  defaultValue={target.value?.value}
                  error={errors.value}
                />
                <PriceInput
                  initial={target.value?.priceModifier ?? 0}
                  error={errors.priceModifier}
                />
                <Checkbox
                  name="isDefault"
                  label="Выбирать по умолчанию"
                  defaultChecked={target.value?.isDefault}
                />
              </>
            )}
          </AdminForm>
        </Modal>
      )}
      {target?.type === 'remove' && (
        <Modal
          open
          title={'Удалить «' + (target.value?.value ?? target.parameter.name) + '»?'}
          onClose={reset}
        >
          <AdminForm
            read={() => undefined}
            submit="Удалить"
            danger
            cancel={reset}
            reload={reload}
            save={(_, request) =>
              save(
                target.value
                  ? { type: 'removeValue', id: target.value.id, parameterId: target.parameter.id }
                  : { type: 'removeParameter', id: target.parameter.id },
                request,
              )
            }
          >
            {() => <p>Это действие нельзя отменить.</p>}
          </AdminForm>
        </Modal>
      )}
      {dialog}
    </>
  );
}
