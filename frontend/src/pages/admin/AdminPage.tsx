import { ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATALOG_LINKS } from '../../features/admin/navigation';
import { useAuth } from '../../hooks/useAuth';
import { PATHS } from '../../router/paths';
import styles from './AdminPage.module.css';
import buttons from '../../components/ui/Button.module.css';

export function AdminPage() {
  const { user } = useAuth();
  return (
    <>
      <title>Панель администратора — FurnitureStore</title>
      <div className={styles.welcome}>
        <h1>Здравствуйте, {user?.firstName}!</h1>
        <p>Здесь можно подготовить новые изделия и обновить каталог магазина.</p>
        <Link to={PATHS.adminNewProduct} className={buttons.button + ' ' + buttons.primary}>
          <Plus size={19} aria-hidden="true" />
          Добавить товар
        </Link>
      </div>
      <h2>Управление каталогом</h2>
      <div className={styles.links}>
        {CATALOG_LINKS.map(({ path, title, icon: Icon, description }) => (
          <Link key={path} to={path}>
            <Icon size={28} aria-hidden="true" />
            <ArrowRight size={20} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
