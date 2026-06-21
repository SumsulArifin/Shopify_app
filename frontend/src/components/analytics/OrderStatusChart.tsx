import { Card, Text, SkeletonBodyText } from '@shopify/polaris';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { formatNumber } from '@/utils/formatters';

interface OrderStatusChartProps {
  data?: {
    total: number;
    fulfilled: number;
    pending: number;
    cancelled: number;
    refunded: number;
  } | null;
  loading?: boolean;
}

const COLORS = ['#5c6ac4', '#47c1bf', '#ffc96b', '#ed6347', '#8c9196'];

export function OrderStatusChart({ data, loading }: OrderStatusChartProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={8} />
      </Card>
    );
  }

  const chartData = data
    ? [
        { name: 'Fulfilled', value: data.fulfilled },
        { name: 'Pending', value: data.pending },
        { name: 'Cancelled', value: data.cancelled },
        { name: 'Refunded', value: data.refunded },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <Card padding="400">
      <Text variant="headingMd" as="h2">Order Status Distribution</Text>
      <div style={{ marginTop: '16px', height: 300 }}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [formatNumber(value), 'Orders']}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <Text variant="bodyMd" tone="subdued" as="p">No order data available</Text>
          </div>
        )}
      </div>
      {data && (
        <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center', gap: '16px' }}>
          <Text variant="bodySm" as="span" tone="subdued">Total: {formatNumber(data.total)}</Text>
        </div>
      )}
    </Card>
  );
}
