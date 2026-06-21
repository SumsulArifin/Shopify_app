import { useState, useCallback } from 'react';
import { Page, Layout, Card, TextField, Select, Text, Badge } from '@shopify/polaris';
import { useOrders } from '@/hooks/useOrders';
import { DataTable } from '@/components/common/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { getPeriodRange } from '@/utils/date-helpers';
import type { OrderStatus } from '@/types';

const statusOptions: Array<{ label: string; value: string }> = [
  { label: 'All Status', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Fulfilled', value: 'FULFILLED' },
  { label: 'Cancelled', value: 'CANCELLED' },
  { label: 'Refunded', value: 'REFUNDED' },
  { label: 'Partially Refunded', value: 'PARTIALLY_REFUNDED' },
];

export function OrdersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const range = getPeriodRange('90days');

  const { data: ordersData, isLoading } = useOrders({
    page,
    limit: 20,
    search: search || undefined,
    status: (statusFilter as OrderStatus) || undefined,
    startDate: range.startDate,
    endDate: range.endDate,
  });

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const columns = [
    {
      title: 'Order',
      key: 'orderNumber',
      render: (item: any) => (
        <Text variant="bodyMd" fontWeight="bold" as="span">
          #{item.orderNumber}
        </Text>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (item: any) => (
        <Text variant="bodyMd" as="span">
          {item.customer
            ? [item.customer.firstName, item.customer.lastName].filter(Boolean).join(' ')
            : 'Guest'}
        </Text>
      ),
    },
    {
      title: 'Email',
      key: 'email',
      render: (item: any) => (
        <Text variant="bodyMd" as="span" tone="subdued">
          {item.email || '-'}
        </Text>
      ),
    },
    {
      title: 'Total',
      key: 'totalPrice',
      render: (item: any) => (
        <Text variant="bodyMd" fontWeight="bold" as="span">
          {formatCurrency(item.totalPrice, item.currency)}
        </Text>
      ),
    },
    {
      title: 'Financial Status',
      key: 'financialStatus',
      render: (item: any) => <StatusBadge status={item.financialStatus} />,
    },
    {
      title: 'Fulfillment',
      key: 'fulfillmentStatus',
      render: (item: any) => {
        const fulfillmentMap: Record<string, string> = {
          fulfilled: 'FULFILLED',
          partial: 'PENDING',
          unfulfilled: 'PENDING',
          restocked: 'REFUNDED',
        };
        return <StatusBadge status={fulfillmentMap[item.fulfillmentStatus] || 'PENDING'} />;
      },
    },
    {
      title: 'Items',
      key: 'orderItems',
      render: (item: any) => (
        <Text variant="bodyMd" as="span">
          {item.orderItems?.length || 0}
        </Text>
      ),
    },
    {
      title: 'Date',
      key: 'createdAt',
      render: (item: any) => (
        <Text variant="bodyMd" as="span" tone="subdued">
          {formatDate(item.createdAt)}
        </Text>
      ),
    },
  ];

  return (
    <Page title="Orders" subtitle="Track and manage orders">
      <Layout>
        <Layout.Section>
          <Card padding="400">
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
              <div style={{ flex: 1 }}>
                <TextField
                  label="Search orders"
                  labelHidden
                  value={search}
                  onChange={handleSearch}
                  placeholder="Search by order # or email..."
                  autoComplete="off"
                  clearButton
                  onClearButtonClick={() => handleSearch('')}
                />
              </div>
              <div>
                <Select
                  label="Status"
                  labelHidden
                  value={statusFilter}
                  onChange={(v) => { setStatusFilter(v); setPage(1); }}
                  options={statusOptions}
                />
              </div>
            </div>
            <DataTable
              columns={columns}
              data={ordersData?.data || []}
              loading={isLoading}
              total={ordersData?.meta?.total}
              page={page}
              limit={20}
              onPageChange={setPage}
              emptyTitle="No orders found"
              emptyDescription="No orders match your search criteria."
            />
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
