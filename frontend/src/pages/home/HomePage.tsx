import { Card, Spinner } from '../../components/ui';
import { EstimateRequestForm } from '../../features/estimate/EstimateRequestForm';
import { useAuth } from '../../hooks/useAuth';
import { estimateRequestService } from '../../services/estimateRequestService';
import { CategoriesSection } from './CategoriesSection';
import { HeroSection } from './HeroSection';
import { AdvantagesSection } from './AdvantagesSection';
import styles from './HomePage.module.css';

function EstimateRequestSection() {
  const { user, isInitializing } = useAuth();
  return (
    <section
      id="estimate"
      aria-labelledby="estimate-title"
      tabIndex={-1}
      className={styles.estimate}
    >
      <Card className={styles.panel}>
        <h2 id="estimate-title">Предварительный расчёт</h2>
        {estimateRequestService.demoNotice && <p>{estimateRequestService.demoNotice}</p>}
        {isInitializing ? (
          <Spinner label="Загрузка контактов" />
        ) : (
          <EstimateRequestForm key={user?.id} user={user} />
        )}
      </Card>
    </section>
  );
}

export function HomePage() {
  return (
    <div className={styles.home}>
      <title>Мебель на заказ — FurnitureStore</title>
      <HeroSection />
      <AdvantagesSection />
      <div className={styles.details}>
        <CategoriesSection />
        <EstimateRequestSection />
      </div>
    </div>
  );
}
