import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, IconButton } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { PATHS } from '../../router/paths';

export function LogoutButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    await logout();
    await navigate(PATHS.home, { replace: true });
  }

  if (iconOnly) {
    return (
      <IconButton
        icon={LogOut}
        label="Выйти"
        title="Выйти"
        loading={loading}
        onClick={handleLogout}
      />
    );
  }

  return (
    <Button variant="ghost" loading={loading} onClick={handleLogout}>
      <LogOut aria-hidden="true" size={18} />
      Выйти
    </Button>
  );
}
