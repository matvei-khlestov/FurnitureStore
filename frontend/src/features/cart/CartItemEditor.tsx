import { useCallback, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { ProductSketch } from '../../components/common/ProductSketch';
import { Alert, Button, Modal, Spinner } from '../../components/ui';
import { useCart } from '../../hooks/useCart';
import { useRequest } from '../../hooks/useRequest';
import { ApiError } from '../../services/api/ApiError';
import { productService } from '../../services/catalogServices';
import type { CartItem } from '../../types/cart.types';
import type { ProductConfiguration } from '../../types/product.types';
import { itemConfiguration } from '../../utils/cart';
import { ProductConfigurator } from '../product/ProductConfigurator';
import styles from './CartItemEditor.module.css';

interface EditorProps {
  item: CartItem;
  onClose: () => void;
}

export function CartItemEditor({ item, onClose }: EditorProps) {
  const { isPending, update } = useCart();
  const saving = isPending(item.id);
  const [selection, setSelection] = useState({
    materialId: item.materialId,
    colorId: item.colorId,
  });
  const [message, setMessage] = useState('');
  const request = useCallback(
    (signal: AbortSignal) => productService.getById(item.productId, signal),
    [item.productId],
  );
  const { data: product, error, retry, loading } = useRequest(request);
  const material = product?.materials.find((m) => m.id === selection.materialId);
  const color = product?.colors.find((c) => c.id === selection.colorId);
  const image = product?.images.find((i) => i.isMain)?.imageUrl ?? item.imageUrl;
  async function save(configuration: ProductConfiguration, previewPrice?: number) {
    setMessage('');
    const result = await update(item, configuration, previewPrice);
    if (result.status === 'success') onClose();
    else if (result.status === 'error') setMessage(result.message);
  }
  return (
    <Modal
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      title="Изменить конфигурацию"
      className={styles.editor}
    >
      {loading && <Spinner label="Загрузка параметров" />}
      {error &&
        (error instanceof ApiError && error.status === 404 ? (
          <Alert variant="warning">Изделие недоступно. Удалите эту позицию из корзины.</Alert>
        ) : (
          <>
            <Alert variant="error">Не удалось загрузить параметры изделия.</Alert>
            <Button onClick={retry}>Повторить</Button>
          </>
        ))}
      {product && (
        <div className={styles.layout}>
          <div className={styles.preview}>
            <h3>{item.productName}</h3>
            {image && color && material ? (
              <ProductSketch
                url={image}
                alt={item.productName}
                color={color}
                material={material}
                fallback={<ImageOff aria-label="Изображение недоступно" />}
              />
            ) : (
              <p>Выберите доступный материал и цвет.</p>
            )}
            {!item.isAvailable && (
              <Alert variant="warning">
                Проверьте параметры. Сохранённая конфигурация больше недоступна.
              </Alert>
            )}
          </div>
          <ProductConfigurator
            product={product}
            initial={itemConfiguration(item)}
            materialId={material?.id ?? ''}
            colorId={color?.id ?? ''}
            onChange={setSelection}
            action={(configuration, unitPrice) => (
              <>
                {message && <Alert variant="error">{message}</Alert>}
                <div className={styles.actions}>
                  <Button
                    disabled={!configuration}
                    loading={saving}
                    onClick={() => {
                      if (configuration) void save(configuration, unitPrice);
                    }}
                  >
                    Сохранить изменения
                  </Button>
                  <Button variant="ghost" onClick={onClose} disabled={saving}>
                    Отмена
                  </Button>
                </div>
              </>
            )}
          />
        </div>
      )}
    </Modal>
  );
}
