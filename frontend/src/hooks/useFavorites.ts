import { useContext } from 'react';
import { FavoritesContext } from '../context/FavoritesContext';

export function useFavorites() {
  const favorites = useContext(FavoritesContext);
  if (!favorites) throw new Error('useFavorites необходимо использовать внутри FavoritesProvider.');
  return favorites;
}
