import { Page, Layout, Grid, Text, SkeletonBodyText, Card } from '@shopify/polaris';
import { useDashboard, useOrdersAnalytics } from '@/hooks/useAnalytics';
import { MetricCard } from '@/components/common/MetricCard';
import { formatCurrency, formatNumber, formatPercentage } from '@/utils/formatters';
import { RevenueChart } from '@/components/analytics/RevenueChart';
import { OrderStatusChart } from '@/components/analytics/OrderStatusChart';
import { TopProductsTable } from '@/components/analytics/TopProductsTable';
import { GeographicMap } from '@/components/analytics/GeographicMap';

export function DashboardPage() {
  const { data: dashboard, isLoading } = useDashboard();
  const { data: ordersAnalytics, isLoading: ordersLoading } = useOrdersAnalytics();

  return (
    <Page title="Dashboard" subtitle="Your store at a glance">
      <Layout>
        <Layout.Section>
          <Grid columns={{ xs: 1, sm: 2, md: 4 }}>
            <Grid.Cell>
              <MetricCard
                title="Today's Revenue"
                value={dashboard ? formatCurrency(dashboard.summary.totalRevenue) : '-'}
                subtitle="Current day total"
                icon={undefined}
                loading={isLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="Total Orders"
                value={dashboard ? formatNumber(dashboard.summary.totalOrders) : '-'}
                subtitle="All time"
                loading={isLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="Average Order Value"
                value={dashboard ? formatCurrency(dashboard.summary.averageOrderValue) : '-'}
                subtitle="Per order"
                loading={isLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="Conversion Rate"
                value={dashboard ? formatPercentage(dashboard.summary.conversionRate) : '-'}
                subtitle="Overall rate"
                loading={isLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="New Customers"
                value={dashboard ? formatNumber(dashboard.summary.newCustomers) : '-'}
                subtitle="This period"
                loading={isLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="Returning Rate"
                value={dashboard ? formatPercentage(dashboard.summary.returningRate) : '-'}
                subtitle="Customer retention"
                loading={isLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="Fulfilled Orders"
                value={ordersAnalytics ? formatNumber(ordersAnalytics.fulfilled) : '-'}
                subtitle={ordersLoading ? '' : `${ordersAnalytics ? ((ordersAnalytics.fulfilled / ordersAnalytics.total) * 100).toFixed(1) : 0}% of total`}
                loading={ordersLoading}
              />
            </Grid.Cell>
            <Grid.Cell>
              <MetricCard
                title="Pending Orders"
                value={ordersAnalytics ? formatNumber(ordersAnalytics.pending) : '-'}
                subtitle={ordersLoading ? '' : `${ordersAnalytics ? ((ordersAnalytics.pending / ordersAnalytics.total) * 100).toFixed(1) : 0}% of total`}
                loading={ordersLoading}
              />
            </Grid.Cell>
          </Grid>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <RevenueChart data={dashboard?.revenue || []} loading={isLoading} />
        </Layout.Section>
        <Layout.Section variant="oneThird">
          <OrderStatusChart data={ordersAnalytics} loading={ordersLoading} />
        </Layout.Section>

        <Layout.Section>
          <TopProductsTable products={dashboard?.products || []} loading={isLoading} />
        </Layout.Section>

        <Layout.Section>
          <GeographicMap data={dashboard?.geographic || []} loading={isLoading} />
        </Layout.Section>
      </Layout>
    </Page>
  );
}
