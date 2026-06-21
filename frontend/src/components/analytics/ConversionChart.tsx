import { Card, Text, SkeletonBodyText } from '@shopify/polaris';
import { formatNumber, formatPercentage } from '@/utils/formatters';

interface ConversionChartProps {
  data?: {
    totalOrders: number;
    uniqueCustomers: number;
    rate: number;
  } | null;
  loading?: boolean;
}

export function ConversionChart({ data, loading }: ConversionChartProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={6} />
      </Card>
    );
  }

  return (
    <Card padding="400">
      <Text variant="headingMd" as="h2">Conversion Metrics</Text>
      <div style={{ marginTop: '16px' }}>
        {data ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '48px', fontWeight: 'bold', color: 'var(--p-color-text-primary)' }}>
                {formatPercentage(data.rate)}
              </div>
              <div style={{ marginTop: '8px' }}>
                <Text variant="bodyMd" tone="subdued" as="p">Conversion Rate</Text>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ textAlign: 'center', padding: '12px', background: 'var(--p-color-bg-surface-secondary)', borderRadius: '8px' }}>
                <Text variant="headingLg" as="p" fontWeight="bold">{formatNumber(data.totalOrders)}</Text>
                <Text variant="bodySm" tone="subdued" as="p">Total Orders</Text>
              </div>
              <div style={{ textAlign: 'center', padding: '12px', background: 'var(--p-color-bg-surface-secondary)', borderRadius: '8px' }}>
                <Text variant="headingLg" as="p" fontWeight="bold">{formatNumber(data.uniqueCustomers)}</Text>
                <Text variant="bodySm" tone="subdued" as="p">Unique Customers</Text>
              </div>
            </div>
          </div>
        ) : (
          <Text variant="bodyMd" tone="subdued" as="p">No conversion data available</Text>
        )}
      </div>
    </Card>
  );
}
