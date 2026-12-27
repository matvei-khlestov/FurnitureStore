import { useRef, useState } from 'react';
import { Button, Modal } from '../../components/ui';
import { useSessionAction } from '../../hooks/useSessionAction';
import { orderService } from '../../services/orderService';
import type { Order } from '../../types/order.types';
import styles from '../../pages/cart/CartPage.module.css';

interface Props {
  id: string;
  token: string;
  onSuccess: (order: Order) => void;
  onFailure: (error: unknown) => void;
}

export function CancelOrderDialog({ id, token, onSuccess, onFailure }: Props) {
  const run = useSessionAction(token);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  function close() {
    if (!busy.current) setOpen(false);
  }
  async function confirm() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      onSuccess(await run((signal) => orderService.cancel(id, token, signal)));
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) onFailure(error);
    } finally {
      busy.current = false;
      setPending(false);
      setOpen(false);
    }
  }
  return (
    <>
      <Button
        variant="secondary"
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        Отменить заявку
      </Button>
      <Modal title="Отменить заявку?" open={open} onClose={close}>
        <p>
          Вы уверены, что хотите отменить заявку? После отмены восстановить её будет невозможно.
        </p>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={pending} onClick={close}>
            Не отменять
          </Button>
          <Button variant="danger" loading={pending} onClick={() => void confirm()}>
            Отменить заявку
          </Button>
        </div>
      </Modal>
    </>
  );
}
