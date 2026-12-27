import { CloudOffIcon } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

export function AnalyticsLoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon={CloudOffIcon}
      title={title}
      description="Check your connection and try again."
      action={{ label: 'Try again', onClick: onRetry }}
    />
  );
}
