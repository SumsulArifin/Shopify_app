import { Card, Text, SkeletonBodyText } from '@shopify/polaris';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useRevenue } from '@/hooks/useAnalytics';
import { formatCurrency } from '@/utils/formatters';
import type { Period } from '@/utils/date-helpers';

interface SalesComparisonChartProps {
  period: Period;
}

type ComparisonPeriod = '7days' | '30days' | '90days';

const periodMap: Record<Period, ComparisonPeriod> = {
  today: '7days',
  '7days': '30days',
  '30days': '90days',
  '90days': '90days',
  '12months': '90days',
  custom: '30days',
};

export function SalesComparisonChart({ period }: SalesComparisonChartProps) {
  const currentPeriod = period;
  const comparisonPeriod = periodMap[period] || '30days';

  const { data: currentData, isLoading: currentLoading } = useRevenue(currentPeriod);
  const { data: comparisonData, isLoading: compLoading } = useRevenue(comparisonPeriod as Period);

  const loading = currentLoading || compLoading;

  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={8} />
      </Card>
    );
  }

  const currentRevenue = currentData?.revenue || [];
  const comparisonRevenue = comparisonData?.revenue || [];

  const currentTotal = currentRevenue.reduce((sum, r) => sum + r.revenue, 0);
  const comparisonTotal = comparisonRevenue.reduce((sum, r) => sum + r.revenue, 0);

  const change = comparisonTotal > 0
    ? ((currentTotal - comparisonTotal) / comparisonTotal) * 100
    : 0;

  const chartData = currentRevenue.slice(-14).map((item, i) => ({
    date: item.date,
    current: item.revenue,
    previous: comparisonRevenue[i]?.revenue || 0,
  }));

  return (
    <Card padding="400">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text variant="headingMd" as="h2">Sales Comparison</Text>
        <Text
          variant="bodyMd"
          as="span"
          tone={change >= 0 ? 'success' : 'critical'}
        >
          {change >= 0 ? '+' : ''}{change.toFixed(1)}%
        </Text>
      </div>
      <div style={{ marginTop: '16px', height: 300 }}>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e1e3e5" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.getMonth() + 1}/${d.getDate()}`;
                }}
              />
              <YAxis
                tick={{ fontSize: 12 }}
                tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), 'Revenue']}
              />
              <Legend />
              <Bar dataKey="current" name="Current Period" fill="#5c6ac4" radius={[4, 4, 0, 0]} />
              <Bar dataKey="previous" name="Previous Period" fill="#e1e3e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <Text variant="bodyMd" tone="subdued" as="p">No comparison data available</Text>
          </div>
        )}
      </div>
    </Card>
  );
}
