import { Card, Text, Icon, SkeletonBodyText } from '@shopify/polaris';
import type { IconProps } from '@shopify/polaris';
import clsx from 'clsx';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: IconProps['source'];
  trend?: { value: number; isPositive: boolean };
  loading?: boolean;
}

export function MetricCard({ title, value, subtitle, icon, trend, loading }: MetricCardProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={3} />
      </Card>
    );
  }

  return (
    <Card padding="400">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ flex: 1 }}>
          <Text variant="bodySm" tone="subdued" as="p">
            {title}
          </Text>
          <Text variant="heading2xl" as="h3" fontWeight="bold" tone={trend && !trend.isPositive ? 'critical' : undefined}>
            {value}
          </Text>
          {subtitle && (
            <Text variant="bodySm" tone="subdued" as="p" truncate>
              {subtitle}
            </Text>
          )}
            {trend && (
            <div style={{ marginTop: '4px', display: 'flex', gap: '4px', alignItems: 'center' }}>
              <Text
                variant="bodySm"
                as="span"
                tone={trend.isPositive ? 'success' : 'critical'}
              >
                {trend.isPositive ? '+' : ''}{trend.value}%
              </Text>
              <Text variant="bodySm" tone="subdued" as="span">
                vs last period
              </Text>
            </div>
          )}
        </div>
        {icon && (
          <div style={{ marginLeft: '12px' }}>
            <Icon source={icon} tone="base" />
          </div>
        )}
      </div>
    </Card>
  );
}
