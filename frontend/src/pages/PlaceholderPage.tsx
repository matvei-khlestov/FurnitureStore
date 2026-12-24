import { Badge } from '../components/ui';
import { EmptyState } from '../components/common/EmptyState';

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <title>{title + ' — FurnitureStore'}</title>
      <EmptyState
        heading="h1"
        title={title}
        icon={<Badge>В разработке</Badge>}
        description="Мы готовим этот раздел. Он появится позже."
      />
    </>
  );
}
