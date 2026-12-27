import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProductQuery } from '../../types/product.types';
import { catalogUrl } from './catalogQuery';
import styles from './CatalogPagination.module.css';

interface PaginationProps {
  label: string;
  headingId: string;
  pageUrl(index: number): string;
  page: number;
  totalPages: number;
}

export function CatalogPagination({
  query,
  ...pages
}: Pick<PaginationProps, 'page' | 'totalPages'> & { query: ProductQuery }) {
  return (
    <Pagination
      {...pages}
      label="Страницы каталога"
      headingId="catalog-heading"
      pageUrl={(page) => catalogUrl({ ...query, page })}
    />
  );
}

export function Pagination({ label, headingId, pageUrl, page, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;
  const start = Math.max(0, Math.min(page - 2, totalPages - 5));
  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => start + i);

  function pageLink(index: number, label: string, icon?: typeof ChevronLeft) {
    const Icon = icon;
    const content = Icon ? <Icon aria-hidden="true" size={18} /> : index + 1;
    if (index < 0 || index >= totalPages) {
      return (
        <button key={label} type="button" aria-label={label} disabled>
          {content}
        </button>
      );
    }
    if (index === page)
      return (
        <span key={index} aria-current="page">
          {content}
        </span>
      );
    return (
      <Link
        key={index + label}
        to={pageUrl(index)}
        aria-label={label}
        onClick={(event) => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            document.getElementById(headingId)?.focus();
          }
        }}
      >
        {content}
      </Link>
    );
  }

  return (
    <nav className={styles.pagination} aria-label={label}>
      {pageLink(page - 1, 'Предыдущая страница', ChevronLeft)}
      {pages.map((index) => pageLink(index, 'Страница ' + (index + 1)))}
      {pageLink(page + 1, 'Следующая страница', ChevronRight)}
    </nav>
  );
}
