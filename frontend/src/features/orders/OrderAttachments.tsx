import { useState } from 'react';
import { Download, FileImage, FileText } from 'lucide-react';
import { Alert, Button } from '../../components/ui';
import { useSessionAction } from '../../hooks/useSessionAction';
import { ApiError } from '../../services/api/ApiError';
import { orderService } from '../../services/orderService';
import type { OrderAttachment } from '../../types/order.types';
import { OrderTime } from './OrderFeedback';
import styles from './Orders.module.css';

function DownloadFile({ file, token }: { file: OrderAttachment; token: string }) {
  const run = useSessionAction(token);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function download() {
    setError('');
    setLoading(true);
    try {
      const data = await run((signal) => orderService.download(file.orderId, file, token, signal));
      const link = document.createElement('a');
      link.download = data.name;
      const url = URL.createObjectURL(data);
      try {
        link.href = url;
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) setError('Вложение не найдено');
      else if (cause instanceof ApiError && cause.status === 403) setError('Нет доступа к файлу.');
      else setError('Не удалось скачать файл. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Button
        variant="ghost"
        loading={loading}
        onClick={() => void download()}
        aria-label={'Скачать ' + file.fileName}
      >
        <Download size={17} aria-hidden="true" />
        Скачать
      </Button>
      {error && <Alert variant="error">{error}</Alert>}
    </>
  );
}

export function OrderAttachments({
  files,
  itemId,
  token,
}: {
  files: OrderAttachment[];
  itemId: string | null;
  token: string;
}) {
  const group = files.filter((file) => file.orderItemId === itemId);
  if (!group.length) return null;
  return (
    <div className={styles.files}>
      <strong>{itemId ? 'Вложения изделия' : 'Общие вложения'}</strong>
      <ul>
        {group.map((file) => {
          const Icon = file.fileType === 'application/pdf' ? FileText : FileImage;
          return (
            <li key={file.id}>
              <Icon size={20} aria-hidden="true" />
              <div>
                {file.fileName}
                <small>
                  {file.fileType.split('/').pop()?.toUpperCase()} ·{' '}
                  <OrderTime value={file.uploadedAt} />
                </small>
              </div>
              {!orderService.downloadNotice && <DownloadFile file={file} token={token} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
