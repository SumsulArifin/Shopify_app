import { useState, useCallback } from 'react';
import { Page, Layout, Card, TextField, Select, Text, Thumbnail, Badge } from '@shopify/polaris';
import { useProducts, useTopProducts, useLowestProducts } from '@/hooks/useProducts';
import { DataTable } from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'top' | 'lowest'>('all');

  const { data: productsData, isLoading } = useProducts({
    page,
    limit: 20,
    search: search || undefined,
    status: statusFilter || undefined,
  });

  const { data: topProducts, isLoading: topLoading } = useTopProducts(10);
  const { data: lowestProducts, isLoading: lowestLoading } = useLowestProducts(10);

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const columns = [
    {
      title: 'Product',
      key: 'title',
      render: (item: any) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Thumbnail
            source={item.imageUrl || ''}
            alt={item.title}
            size="small"
          />
          <Text variant="bodyMd" fontWeight="bold" as="span">{item.title}</Text>
        </div>
      ),
    },
    {
      title: 'Type',
      key: 'productType',
      render: (item: any) => <Text variant="bodyMd" as="span">{item.productType || '-'}</Text>,
    },
    {
      title: 'Price',
      key: 'price',
      render: (item: any) => <Text variant="bodyMd" as="span">{formatCurrency(item.price)}</Text>,
    },
    {
      title: 'Inventory',
      key: 'inventoryCount',
      render: (item: any) => (
        <Badge tone={item.inventoryCount > 0 ? 'success' : 'critical'}>
          {item.inventoryCount}
        </Badge>
      ),
    },
    {
      title: 'Total Sold',
      key: 'totalSold',
      render: (item: any) => <Text variant="bodyMd" as="span">{item.totalSold}</Text>,
    },
    {
      title: 'Total Revenue',
      key: 'totalSales',
      render: (item: any) => <Text variant="bodyMd" as="span">{formatCurrency(item.totalSales)}</Text>,
    },
    {
      title: 'Status',
      key: 'status',
      render: (item: any) => (
        <Badge tone={item.status === 'active' ? 'success' : 'critical'}>
          {item.status}
        </Badge>
      ),
    },
  ];

  const renderTable = () => {
    switch (activeTab) {
      case 'top':
        return (
          <DataTable
            columns={columns}
            data={topProducts || []}
            loading={topLoading}
            emptyTitle="No products found"
            emptyDescription="Start selling products to see your top performers."
          />
        );
      case 'lowest':
        return (
          <DataTable
            columns={columns}
            data={lowestProducts || []}
            loading={lowestLoading}
            emptyTitle="No products found"
            emptyDescription="All products are performing well!"
          />
        );
      default:
        return (
          <DataTable
            columns={columns}
            data={productsData?.data || []}
            loading={isLoading}
            total={productsData?.meta?.total}
            page={page}
            limit={20}
            onPageChange={setPage}
            emptyTitle="No products found"
            emptyDescription="Try adjusting your search or filter."
          />
        );
    }
  };

  return (
    <Page title="Products" subtitle="Manage and analyze your product catalog">
      <Layout>
        <Layout.Section>
          <Card padding="400">
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
              <div style={{ flex: 1 }}>
                <TextField
                  label="Search products"
                  labelHidden
                  value={search}
                  onChange={handleSearch}
                  placeholder="Search by product name..."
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
                  options={[
                    { label: 'All Status', value: '' },
                    { label: 'Active', value: 'active' },
                    { label: 'Archived', value: 'archived' },
                    { label: 'Draft', value: 'draft' },
                  ]}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              {(['all', 'top', 'lowest'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setActiveTab(tab); setPage(1); }}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: activeTab === tab ? 'var(--p-color-bg-primary)' : 'var(--p-color-bg-surface)',
                    color: activeTab === tab ? 'var(--p-color-text-primary)' : 'var(--p-color-text)',
                    fontWeight: activeTab === tab ? 'bold' : 'normal',
                  }}
                >
                  {tab === 'all' ? 'All Products' : tab === 'top' ? 'Top Selling' : 'Lowest Selling'}
                </button>
              ))}
            </div>
            {renderTable()}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
