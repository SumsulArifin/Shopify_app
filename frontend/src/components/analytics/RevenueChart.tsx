import { Card, Text, SkeletonBodyText } from '@shopify/polaris';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency } from '@/utils/formatters';

interface RevenueChartProps {
  data: Array<{ date: string; revenue: number }>;
  loading?: boolean;
  title?: string;
}

export function RevenueChart({ data, loading, title = 'Revenue Over Time' }: RevenueChartProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={8} />
      </Card>
    );
  }

  return (
    <Card padding="400">
      <Text variant="headingMd" as="h2">{title}</Text>
      <div style={{ marginTop: '16px', height: 300 }}>
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5c6ac4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#5c6ac4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e1e3e5" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.getMonth() + 1}/${d.getDate()}`;
                }}
              />
              <YAxis
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                labelFormatter={(label) => new Date(label).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#5c6ac4"
                fill="url(#revenueGradient)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <Text variant="bodyMd" tone="subdued" as="p">No revenue data available</Text>
          </div>
        )}
      </div>
    </Card>
  );
}
