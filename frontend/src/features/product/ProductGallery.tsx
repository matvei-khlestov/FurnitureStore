import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { ProductImage } from '../../types/product.types';
import { ProductSketch } from '../../components/common/ProductSketch';
import type { ProductFinish } from '../../services/productSketch';
import styles from './ProductGallery.module.css';

interface GalleryProps extends ProductFinish {
  name: string;
  images: ProductImage[];
}

export function ProductGallery({ name, images, color, material }: GalleryProps) {
  const [chosen, setChosen] = useState<string>();
  const ordered = images.toSorted((a, b) => a.displayOrder - b.displayOrder);
  const current =
    ordered.find((image) => image.id === chosen) ??
    ordered.find((image) => image.isMain) ??
    ordered[0];

  function picture(image: ProductImage | undefined, thumbnail = false) {
    const fallback = (
      <span className={styles.fallback}>
        <ImageOff size={thumbnail ? 20 : 36} aria-hidden="true" />
        {!thumbnail && 'Изображение недоступно'}
      </span>
    );
    if (!image?.imageUrl) return fallback;
    return (
      <ProductSketch
        url={image.imageUrl}
        color={color}
        material={material}
        fallback={fallback}
        alt={thumbnail ? '' : name + ' — изображение ' + (ordered.indexOf(image) + 1)}
      />
    );
  }
  return (
    <section
      className={styles.gallery}
      aria-label="Галерея изделия"
      title="Оттенок и фактура материала показаны приблизительно."
    >
      <div className={styles.main} aria-live="polite">
        {picture(current)}
      </div>
      {ordered.length > 1 && (
        <div className={styles.thumbs}>
          {ordered.map((image, index) => (
            <button
              type="button"
              key={image.id}
              aria-label={'Изображение ' + (index + 1) + ' из ' + ordered.length}
              aria-pressed={image.id === current.id}
              onClick={() => setChosen(image.id)}
            >
              {picture(image, true)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
