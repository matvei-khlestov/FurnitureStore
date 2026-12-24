import { Outlet } from 'react-router-dom';
import { Card } from '../components/ui';
import { authService } from '../services/authService';
import styles from './Layouts.module.css';

export function AuthLayout() {
  return (
    <div className={styles.auth}>
      <Card>
        <Outlet />
      </Card>
      {authService.demoNotice && <p className={styles.notice}>{authService.demoNotice}</p>}
    </div>
  );
}
