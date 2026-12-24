import { PencilRuler, Ruler, SwatchBook, Truck } from 'lucide-react';
import styles from './HomePage.module.css';

const ADVANTAGES = [
  { icon: Ruler, text: 'Индивидуальные размеры' },
  { icon: SwatchBook, text: 'Выбор материалов и цветов' },
  { icon: PencilRuler, text: 'Расчёт по эскизу' },
  { icon: Truck, text: 'Доставка и самовывоз' },
];

export function AdvantagesSection() {
  return (
    <ul className={styles.advantages} aria-label="Преимущества магазина">
      {ADVANTAGES.map(({ icon: Icon, text }) => (
        <li key={text}>
          <Icon aria-hidden="true" size={27} strokeWidth={1.5} />
          {text}
        </li>
      ))}
    </ul>
  );
}
