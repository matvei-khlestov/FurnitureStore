import { useEffect, useState } from 'react';
import { Alert, Input } from '../../components/ui';
import { IMAGE_TYPES, validateImage } from '../../services/catalogUpload';
import { Preview } from './AdminControls';
import styles from './Admin.module.css';

export function ImageInput({ onFile }: { onFile: (file?: File) => void }) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!file) return;
    let active = true;
    let url: string;
    validateImage(file)
      .then(() => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setPreview(url);
        onFile(file);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Не удалось открыть изображение.');
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, onFile]);
  return (
    <>
      <Input
        type="file"
        label="Изображение"
        name="file"
        accept={IMAGE_TYPES.join(',')}
        hint="JPEG, PNG или WebP до 10 МБ. Цвет и фактура на фотографии не меняются."
        error={error}
        onChange={(event) => {
          onFile(undefined);
          setError('');
          setPreview('');
          setFile(event.target.files?.[0]);
        }}
      />
      {preview && (
        <div className={styles.photo}>
          <Preview url={preview} alt="Предварительный просмотр" />
        </div>
      )}
      {!preview && file && !error && <Alert>Проверяем изображение…</Alert>}
    </>
  );
}
