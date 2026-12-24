import { ArrowDown, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import sofaUrl from '/images/products/sofa.svg?inline';
import { PATHS } from '../../router/paths';
import buttons from '../../components/ui/Button.module.css';
import styles from './HomePage.module.css';

export function HeroSection() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.copy}>
        <p className={styles.eyebrow}>Для вашего интерьера</p>
        <h1 id="hero-title">
          Мебель
          <br />
          на заказ
        </h1>
        <p className={styles.description}>
          Изготовим мебель по вашим размерам. Выберите модель, материал и цвет или пришлите свой
          эскиз.
        </p>
        <div className={styles.actions}>
          <Link to={PATHS.catalog} className={`${buttons.button} ${buttons.primary}`}>
            Перейти в каталог <ArrowRight size={19} aria-hidden="true" />
          </Link>
          <a href="#estimate" className={styles.textLink}>
            Запросить расчёт <ArrowDown size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className={styles.drawing}>
        <img
          src={sofaUrl}
          width="760"
          height="480"
          alt="Эскиз бежевого дивана с зелёной подушкой"
        />
      </div>
    </section>
  );
}
