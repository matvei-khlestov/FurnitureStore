import { useState } from 'react';
import { Check, ChevronDown, Circle, SlidersHorizontal, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Select } from '../../components/ui';
import type { ProductQuery } from '../../types/product.types';
import type { CatalogOptions } from './loadCatalogOptions';
import { catalogUrl } from './catalogQuery';
import styles from './CatalogFilters.module.css';

interface FilterProps {
  options: CatalogOptions;
  query: ProductQuery;
}

export function CatalogFilters({ options, query }: FilterProps) {
  const { categories, materials, colors } = options;
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const count = [query.categoryId, query.materialId, query.colorId].filter(Boolean).length;
  const heading = (
    <>
      <SlidersHorizontal size={19} aria-hidden="true" /> Фильтры
      {count > 0 && <Badge variant="success">{count}</Badge>}
    </>
  );

  function change(filter: ProductQuery) {
    return catalogUrl({ ...query, ...filter, page: 0 });
  }

  return (
    <aside className={styles.filters} aria-label="Фильтры каталога">
      <h2 className={styles.heading}>{heading}</h2>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls="catalog-filters"
        onClick={() => setExpanded(!expanded)}
      >
        {heading}
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id="catalog-filters" className={styles.options}>
        <div className={styles.mobileCategory}>
          <Select
            label="Категория"
            name="categoryId"
            value={query.categoryId ?? ''}
            onChange={(event) =>
              void navigate(change({ categoryId: event.target.value || undefined }))
            }
          >
            <option value="">Все категории</option>
            {categories.map(({ id, name }) => (
              <option value={id} key={id}>
                {name}
              </option>
            ))}
          </Select>
        </div>
        <nav aria-label="Категории мебели" className={styles.categories}>
          <h3>Категория</h3>
          <Link
            to={change({ categoryId: undefined })}
            aria-current={!query.categoryId ? 'page' : undefined}
          >
            Все категории
          </Link>
          {categories.map(({ id, name }) => (
            <Link
              key={id}
              to={change({ categoryId: id })}
              aria-current={query.categoryId === id ? 'page' : undefined}
            >
              {name}
            </Link>
          ))}
        </nav>

        <Select
          label="Материал"
          name="materialId"
          value={query.materialId ?? ''}
          onChange={(event) =>
            void navigate(change({ materialId: event.target.value || undefined }))
          }
        >
          <option value="">Все материалы</option>
          {materials.map(({ id, name }) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </Select>

        <div className={styles.colors} role="group" aria-labelledby="color-title">
          <h3 id="color-title">Цвет</h3>
          {colors.map(({ id, name, hexCode }) => {
            const selected = id === query.colorId;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => void navigate(change({ colorId: selected ? undefined : id }))}
              >
                <Circle size={19} fill={hexCode} strokeWidth={0.75} aria-hidden="true" />
                {name}
                {selected && <Check size={17} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

export function ActiveFilters({ options, query }: FilterProps) {
  const filters = [
    {
      field: 'categoryId',
      label: options.categories.find((entry) => entry.id === query.categoryId)?.name,
    },
    {
      field: 'materialId',
      label: options.materials.find((entry) => entry.id === query.materialId)?.name,
    },
    { field: 'colorId', label: options.colors.find((entry) => entry.id === query.colorId)?.name },
    { field: 'search', label: query.search && '«' + query.search + '»' },
  ].filter((filter) => filter.label);
  if (!filters.length) return null;
  return (
    <nav className={styles.active} aria-label="Активные фильтры">
      {filters.map(({ field, label }) => (
        <Link
          key={field}
          to={catalogUrl({ ...query, [field]: undefined, page: 0 })}
          aria-label={field === 'search' ? 'Очистить поиск ' + label : 'Убрать фильтр ' + label}
        >
          <span>{label}</span>
          <X size={15} aria-hidden="true" />
        </Link>
      ))}
      <Link to={catalogUrl({ size: query.size })} className={styles.reset}>
        Сбросить фильтры
      </Link>
    </nav>
  );
}
