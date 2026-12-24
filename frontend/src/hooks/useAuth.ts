import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth необходимо использовать внутри AuthProvider.');
  return auth;
}
