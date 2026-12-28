import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Alert, Badge, Checkbox, Radio } from '../../components/ui';
import { useCart } from '../../hooks/useCart';
import { fieldText, useForm } from '../../hooks/useForm';
import { ApiError } from '../../services/api/ApiError';
import { orderService } from '../../services/orderService';
import type { CreateOrderRequest, Order, OrderFiles } from '../../types/order.types';
import type { User } from '../../types/user.types';
import { CheckoutAttachments, type SelectedFile } from './CheckoutAttachments';
import { CheckoutContacts } from './CheckoutContacts';
import { selectionKey } from '../../utils/cart';
import { CheckoutItems, CheckoutSelection } from './CheckoutItems';
import { CheckoutSummary } from './CheckoutSummary';
import { CheckoutText } from './CheckoutText';
import { useOrderCalculation } from './useOrderCalculation';
import { contacts, validateFiles, validateOrder } from './validation';
import styles from './CheckoutForm.module.css';

interface CheckoutProps {
  user: User;
  token: string;
  onSuccess(order: Order): void;
  onConflict(): void;
}

const CHANGED =
  'Состав или стоимость заявки изменились. Проверьте обновлённые данные и подтвердите оформление ещё раз.';
const UNCERTAIN =
  'Не удалось подтвердить результат отправки. Заявка могла быть создана. Проверьте корзину и уточните статус в магазине перед повторным оформлением.';

function describeError(cause: unknown) {
  if (cause instanceof ApiError) {
    if (cause.status === 413 || cause.status === 415)
      return 'Проверьте размер и формат прикреплённых файлов.';
    if (cause.status === 403) return 'Нет доступа к оформлению заявки.';
    if (cause.status === 400 || cause.status === 422) return cause.message;
  }
  return 'Не удалось оформить заявку. Данные формы сохранены. Попробуйте ещё раз.';
}

export function CheckoutForm({ user, token, onSuccess, onConflict }: CheckoutProps) {
  const { items, pending, refresh, checkout, pricesChanged } = useCart();
  const [chosen, setChosen] = useState(() =>
    items.filter((item) => item.isAvailable).map(selectionKey),
  );
  const selected = useMemo(
    () => items.filter((item) => item.isAvailable && chosen.includes(selectionKey(item))),
    [chosen, items],
  );
  const [delivery, setDelivery] = useState(false);
  const [address, setAddress] = useState('');
  const [assembly, setAssembly] = useState(false);
  const [files, setFiles] = useState<Record<string, SelectedFile[]>>({});
  const [changed, setChanged] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const calculation = useOrderCalculation(selected, delivery ? address : null, assembly, token);
  const refreshing = useRef(false);
  const [refreshFailed, setRefreshFailed] = useState(false);

  async function updateCart() {
    onConflict();
    setChanged(true);
    setRefreshFailed(false);
    refreshing.current = true;
    const result = await refresh();
    if (result.status !== 'success') setRefreshFailed(true);
  }
  const refreshIfNeeded = useEffectEvent(() => {
    if (calculation.data) refreshing.current = false;
    if (calculation.needsRefresh && !refreshing.current) void updateCart();
  });
  useEffect(() => {
    refreshIfNeeded();
  }, [calculation.needsRefresh, calculation.data]);

  function read(form: FormData): CreateOrderRequest {
    return {
      ...contacts({
        customerName: fieldText(form, 'customerName'),
        customerEmail: fieldText(form, 'customerEmail'),
        customerPhone: fieldText(form, 'customerPhone'),
      }),
      calculationId: calculation.data?.calculationId ?? '',
      ...(delivery
        ? { deliveryType: 'DELIVERY', deliveryAddress: address.trim(), assemblyRequired: assembly }
        : { deliveryType: 'PICKUP', deliveryAddress: null, assemblyRequired: false }),
      comment: fieldText(form, 'comment').trim() || null,
      items: selected.map(({ id }) => ({
        cartItemId: id,
        comment: fieldText(form, 'itemComment_' + id).trim() || null,
      })),
    };
  }
  function list(field: string) {
    return (files[field] ?? []).map((entry) => entry.file);
  }
  async function send(data: CreateOrderRequest) {
    if (!calculation.data || pending || uncertain || refreshFailed) return;
    const uploads: OrderFiles = {
      attachments: list('attachments'),
      itemAttachments: Object.fromEntries(
        selected.map((item) => [item.id, list(selectionKey(item))]),
      ),
    };
    const fieldErrors = await validateFiles(uploads);
    if (fieldErrors.length)
      throw new ApiError({
        fieldErrors,
        status: fieldErrors[0].status,
        path: '/orders',
        code: fieldErrors[0].code,
        message: 'Проверьте вложения.',
      });
    let submitted = false;
    try {
      const result = await checkout(selected, async (signal) => {
        signal.throwIfAborted();
        submitted = true;
        const order = await orderService.create(data, uploads, token, signal);
        if (!signal.aborted) onSuccess(order);
      });
      if (result.status === 'outdated') {
        onConflict();
        setChanged(true);
        return;
      }
      if (result.status === 'cancelled') throw new Error('Операция отменена.');
    } catch (cause) {
      if (cause instanceof ApiError) {
        if (cause.code === 'ORDER_CALCULATION_OUTDATED') {
          await updateCart();
          return;
        } else if (
          submitted &&
          (cause.code === 'NETWORK_ERROR' || cause.code === 'INVALID_RESPONSE')
        ) {
          setUncertain(true);
          return;
        } else if (cause.fieldErrors.length) {
          const fieldErrors = cause.fieldErrors.map((issue) => {
            const index = issue.field.match(/^items\[(\d+)\]\.comment$/)?.[1];
            const item = index && data.items[Number(index)];
            return item ? { ...issue, field: 'itemComment_' + item.cartItemId } : issue;
          });
          throw new ApiError({ ...cause, message: cause.message, fieldErrors }, cause);
        }
      }
      throw cause;
    }
  }

  const { errors, error, loading, formProps, clearFeedback } = useForm(
    read,
    validateOrder,
    send,
    describeError,
  );
  function changeFiles(name: string, next: SelectedFile[], key = name) {
    clearFeedback(name);
    setFiles((current) => ({ ...current, [key]: next }));
  }
  const warning = uncertain
    ? UNCERTAIN
    : changed
      ? CHANGED
      : pricesChanged
        ? 'Стоимость изделий обновилась. Проверьте сумму перед оформлением.'
        : '';
  const itemErrors = { ...calculation.fieldErrors, ...errors };
  return (
    <form {...formProps} className={styles.form}>
      <CheckoutSelection
        items={items}
        selected={selected}
        disabled={loading}
        error={itemErrors.cartItemIds}
        onSelectAll={(checked) => {
          clearFeedback('cartItemIds');
          setChosen(checked ? items.filter((item) => item.isAvailable).map(selectionKey) : []);
        }}
      />
      <div className={styles.layout}>
        <fieldset className={styles.main} disabled={loading}>
          <CheckoutItems
            items={items}
            selected={selected}
            files={files}
            errors={itemErrors}
            changeFiles={changeFiles}
            onSelect={(id, checked) =>
              setChosen(
                items
                  .filter((item) => (item.id === id ? checked : selected.includes(item)))
                  .map(selectionKey),
              )
            }
          />
          <section className={styles.section} aria-labelledby="contact-heading">
            <div className={styles.heading}>
              <Badge>Шаг 2</Badge>
              <h2 id="contact-heading">Контактные данные</h2>
            </div>
            <CheckoutContacts user={user} errors={errors} />
          </section>
          <section className={styles.section} aria-labelledby="method-heading">
            <div className={styles.heading}>
              <Badge>Шаг 3</Badge>
              <h2 id="method-heading">Способ получения</h2>
            </div>
            <div role="radiogroup" aria-labelledby="method-heading" className={styles.options}>
              <Radio
                name="deliveryType"
                label="Самовывоз"
                value="PICKUP"
                checked={!delivery}
                error={errors.deliveryType || calculation.fieldErrors.deliveryType}
                onChange={() => {
                  setDelivery(false);
                  setAssembly(false);
                }}
              />
              <Radio
                name="deliveryType"
                label="Доставка"
                value="DELIVERY"
                checked={delivery}
                onChange={() => setDelivery(true)}
              />
            </div>
            {delivery && (
              <CheckoutText
                label="Адрес доставки"
                name="deliveryAddress"
                address={address}
                onAddressChange={setAddress}
                placeholder="Город, улица, дом, квартира"
                error={errors.deliveryAddress || calculation.fieldErrors.deliveryAddress}
              />
            )}
            <Checkbox
              name="assemblyRequired"
              label="Сборка мебели"
              checked={assembly}
              disabled={!delivery}
              hint={!delivery ? 'Сборку можно выбрать при доставке.' : undefined}
              error={errors.assemblyRequired || calculation.fieldErrors.assemblyRequired}
              onChange={(event) => setAssembly(event.target.checked)}
            />
          </section>
          <section className={styles.section} aria-label="Дополнительно">
            <CheckoutText
              label="Комментарий к заявке"
              name="comment"
              error={errors.comment}
              placeholder="Пожелания ко всей заявке"
            />
            <CheckoutAttachments
              name="attachments"
              files={files.attachments ?? []}
              onChange={(next) => changeFiles('attachments', next)}
              label="Прикрепить файлы к заявке"
              error={errors.attachments}
            />
            {orderService.demoNotice && <Alert>{orderService.demoNotice}</Alert>}
          </section>
        </fieldset>
        <CheckoutSummary
          selected={selected}
          calculation={
            refreshFailed ? { ...calculation, data: undefined, needsRefresh: true } : calculation
          }
          warning={warning}
          blocked={pending || uncertain}
          submitting={loading}
          error={error}
          onRetry={() => {
            if (refreshFailed || calculation.needsRefresh) void updateCart();
            else calculation.retry();
          }}
        />
      </div>
    </form>
  );
}
