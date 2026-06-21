import { Card, Text, SkeletonBodyText } from '@shopify/polaris';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatNumber } from '@/utils/formatters';

interface GeographicMapProps {
  data: Array<{ country: string; count: number }>;
  loading?: boolean;
}

export function GeographicMap({ data, loading }: GeographicMapProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={8} />
      </Card>
    );
  }

  const sorted = [...data].sort((a, b) => b.count - a.count).slice(0, 10);

  return (
    <Card padding="400">
      <Text variant="headingMd" as="h2">Geographic Distribution</Text>
      <div style={{ marginTop: '16px', height: 300 }}>
        {sorted.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={sorted}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e1e3e5" />
              <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(val) => formatNumber(val)} />
              <YAxis type="category" dataKey="country" tick={{ fontSize: 12 }} width={120} />
              <Tooltip formatter={(value: number) => [formatNumber(value), 'Customers']} />
              <Bar dataKey="count" fill="#5c6ac4" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <Text variant="bodyMd" tone="subdued" as="p">No geographic data available</Text>
          </div>
        )}
      </div>
    </Card>
  );
}
