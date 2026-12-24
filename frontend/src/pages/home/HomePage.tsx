import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import sofaUrl from '/images/products/sofa.svg?inline';
import { PATHS } from '../../router/paths';
import buttons from '../../components/ui/Button.module.css';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <section className={styles.hero}>
      <title>Мебель на заказ — FurnitureStore</title>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>Скоро открытие</p>
        <h1>
          Мебель
          <br />
          на заказ
        </h1>
        <p className={styles.description}>
          Готовим каталог мебели, которую можно будет заказать по вашим размерам и в выбранной
          обивке.
        </p>
        <Link to={PATHS.catalog} className={`${buttons.button} ${buttons.primary}`}>
          Перейти в каталог <ArrowRight size={19} aria-hidden="true" />
        </Link>
      </div>
      <div className={styles.drawing} aria-hidden="true">
        <img src={sofaUrl} width="760" height="480" alt="" />
      </div>
    </section>
  );
}
