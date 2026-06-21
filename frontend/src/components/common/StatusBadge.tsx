import { Badge } from '@shopify/polaris';
import type { BadgeProps } from '@shopify/polaris';
import { getStatusColor } from '@/utils/formatters';

interface StatusBadgeProps {
  status: string;
  progress?: BadgeProps['progress'];
}

export function StatusBadge({ status, progress }: StatusBadgeProps) {
  const statusMap: Record<string, string> = {
    FULFILLED: 'Fulfilled',
    PENDING: 'Pending',
    CANCELLED: 'Cancelled',
    REFUNDED: 'Refunded',
    CONFIRMED: 'Confirmed',
    PARTIALLY_REFUNDED: 'Partially Refunded',
    active: 'Active',
    archived: 'Archived',
    draft: 'Draft',
  };

  return (
    <Badge tone={getStatusColor(status) as BadgeProps['tone']} progress={progress}>
      {statusMap[status] || status}
    </Badge>
  );
}
