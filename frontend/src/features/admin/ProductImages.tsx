import { useState } from 'react';
import { ArrowLeft, ArrowRight, Star, Trash2 } from 'lucide-react';
import { Badge, Checkbox, IconButton, Modal } from '../../components/ui';
import type { ProductImage } from '../../types/product.types';
import type { ProductChange } from '../../services/adminService';
import { AdminForm, Preview } from './AdminControls';
import type { SectionProps } from './ProductFields';
import { ImageInput } from './ImageInput';
import styles from './Admin.module.css';

export function ProductImages({ product, save, onEdit, reset, reload }: SectionProps) {
  const { images } = product;
  const [file, setFile] = useState<File>();
  const [action, setAction] = useState<{ title: string; change: ProductChange }>();
  function move(image: ProductImage, displayOrder: number) {
    setAction({
      title: 'Переместить изображение на позицию ' + (displayOrder + 1) + '?',
      change: { type: 'image', id: image.id, data: { isMain: image.isMain, displayOrder } },
    });
  }
  return (
    <>
      {!images.length ? (
        <p>В галерее пока нет изображений.</p>
      ) : (
        <div className={styles.gallery}>
          {images.map((image, index) => (
            <article key={image.id} className={styles.stack}>
              <Preview url={image.imageUrl} alt={'Изображение ' + (index + 1)} />
              <div className={styles.inline}>
                <strong>№ {index + 1}</strong>
                {image.isMain && <Badge variant="success">Главное</Badge>}
              </div>
              <div className={styles.icons}>
                <IconButton
                  title="Раньше"
                  label={'Переместить раньше, № ' + (index + 1)}
                  icon={ArrowLeft}
                  disabled={!index || !!file}
                  onClick={() => move(image, index - 1)}
                />
                <IconButton
                  title="Позже"
                  label={'Переместить позже, № ' + (index + 1)}
                  icon={ArrowRight}
                  disabled={index === images.length - 1 || !!file}
                  onClick={() => move(image, index + 1)}
                />
                <IconButton
                  title="Сделать главным"
                  label={'Сделать главным № ' + (index + 1)}
                  icon={Star}
                  disabled={image.isMain || !!file}
                  onClick={() =>
                    setAction({
                      title: 'Сделать изображение № ' + (index + 1) + ' главным?',
                      change: {
                        type: 'image',
                        id: image.id,
                        data: { isMain: true, displayOrder: index },
                      },
                    })
                  }
                />
                <IconButton
                  title="Удалить"
                  label={'Удалить изображение № ' + (index + 1)}
                  icon={Trash2}
                  disabled={!!file}
                  onClick={() =>
                    setAction({
                      title: 'Удалить изображение № ' + (index + 1) + '?',
                      change: { type: 'removeImage', id: image.id },
                    })
                  }
                />
              </div>
            </article>
          ))}
        </div>
      )}
      <AdminForm
        read={(form) => form.has('main')}
        onEdit={onEdit}
        cancel={reset}
        reload={reload}
        submit="Добавить изображение"
        disabled={!file}
        save={async (main, request) => {
          if (file)
            await save(
              {
                type: 'addImage',
                file,
                data: { displayOrder: images.length, isMain: main || !images.length },
              },
              request,
            );
        }}
      >
        {() => (
          <>
            <ImageInput onFile={setFile} />
            {!!images.length && <Checkbox name="main" label="Сделать главным" />}
          </>
        )}
      </AdminForm>
      {action && (
        <Modal open title={action.title} onClose={() => setAction(undefined)}>
          <AdminForm
            read={() => action.change}
            save={save}
            danger={action.change.type === 'removeImage'}
            submit="Подтвердить"
            cancel={() => setAction(undefined)}
            reload={reload}
          >
            {() => null}
          </AdminForm>
        </Modal>
      )}
    </>
  );
}
