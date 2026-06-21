import { useState, useCallback } from 'react';
import { Page, Layout, Card, TextField, Text } from '@shopify/polaris';
import { useCustomers, useLifetimeValue, usePurchaseFrequency } from '@/hooks/useCustomers';
import { DataTable } from '@/components/common/DataTable';
import { MetricCard } from '@/components/common/MetricCard';
import { formatCurrency, formatDate, getInitials } from '@/utils/formatters';
import { StatusBadge } from '@/components/common/StatusBadge';

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data: customersData, isLoading } = useCustomers({
    page,
    limit: 20,
    search: search || undefined,
  });

  const { data: ltv, isLoading: ltvLoading } = useLifetimeValue();
  const { data: freqData, isLoading: freqLoading } = usePurchaseFrequency();

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const columns = [
    {
      title: 'Customer',
      key: 'name',
      render: (item: any) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'var(--p-color-bg-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 'bold',
              fontSize: '14px',
            }}
          >
            {getInitials(item.firstName, item.lastName)}
          </div>
          <div>
            <Text variant="bodyMd" fontWeight="bold" as="span">
              {[item.firstName, item.lastName].filter(Boolean).join(' ') || 'Unknown'}
            </Text>
            <Text variant="bodySm" tone="subdued" as="div">
              {item.email || 'No email'}
            </Text>
          </div>
        </div>
      ),
    },
    {
      title: 'Country',
      key: 'country',
      render: (item: any) => <Text variant="bodyMd" as="span">{item.country || '-'}</Text>,
    },
    {
      title: 'Orders',
      key: 'totalOrders',
      render: (item: any) => <Text variant="bodyMd" as="span">{item.totalOrders}</Text>,
    },
    {
      title: 'Total Spent',
      key: 'totalSpent',
      render: (item: any) => <Text variant="bodyMd" as="span">{formatCurrency(item.totalSpent)}</Text>,
    },
    {
      title: 'AOV',
      key: 'averageOrderValue',
      render: (item: any) => <Text variant="bodyMd" as="span">{formatCurrency(item.averageOrderValue)}</Text>,
    },
    {
      title: 'LTV',
      key: 'lifetimeValue',
      render: (item: any) => <Text variant="bodyMd" as="span">{formatCurrency(item.lifetimeValue)}</Text>,
    },
    {
      title: 'Type',
      key: 'isReturning',
      render: (item: any) => (
        <StatusBadge
          status={item.isReturning ? 'FULFILLED' : 'PENDING'}
          progress={item.isReturning ? 'complete' : 'incomplete'}
        />
      ),
    },
    {
      title: 'Created',
      key: 'createdAt',
      render: (item: any) => <Text variant="bodyMd" as="span">{formatDate(item.createdAt)}</Text>,
    },
  ];

  return (
    <Page title="Customers" subtitle="Customer insights and analytics">
      <Layout>
        <Layout.Section>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <MetricCard
              title="Total Lifetime Value"
              value={ltv ? formatCurrency(ltv.total) : '-'}
              subtitle="Across all customers"
              loading={ltvLoading}
            />
            <MetricCard
              title="Average LTV"
              value={ltv ? formatCurrency(ltv.average) : '-'}
              subtitle="Per customer"
              loading={ltvLoading}
            />
          </div>
        </Layout.Section>

        <Layout.Section>
          <Card padding="400">
            <div style={{ marginBottom: '16px' }}>
              <TextField
                label="Search customers"
                labelHidden
                value={search}
                onChange={handleSearch}
                placeholder="Search by name or email..."
                autoComplete="off"
                clearButton
                onClearButtonClick={() => handleSearch('')}
              />
            </div>
            <DataTable
              columns={columns}
              data={customersData?.data || []}
              loading={isLoading}
              total={customersData?.meta?.total}
              page={page}
              limit={20}
              onPageChange={setPage}
              emptyTitle="No customers found"
              emptyDescription="Try adjusting your search."
            />
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
