import { Card, Text, Thumbnail, SkeletonBodyText } from '@shopify/polaris';
import { formatCurrency } from '@/utils/formatters';

interface TopProductsTableProps {
  products: Array<{
    id: string;
    title: string;
    totalSales: number;
    totalSold: number;
    inventoryCount: number;
    imageUrl: string | null;
  }>;
  loading?: boolean;
}

export function TopProductsTable({ products, loading }: TopProductsTableProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={6} />
      </Card>
    );
  }

  const sorted = [...products].sort((a, b) => b.totalSold - a.totalSold).slice(0, 5);

  return (
    <Card padding="400">
      <Text variant="headingMd" as="h2">Top 5 Selling Products</Text>
      <div style={{ marginTop: '12px' }}>
        {sorted.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--p-color-border-subdued)' }}>
                <th style={{ padding: '8px', textAlign: 'left' }}><Text variant="bodySm" tone="subdued" as="span">Product</Text></th>
                <th style={{ padding: '8px', textAlign: 'right' }}><Text variant="bodySm" tone="subdued" as="span">Sold</Text></th>
                <th style={{ padding: '8px', textAlign: 'right' }}><Text variant="bodySm" tone="subdued" as="span">Revenue</Text></th>
                <th style={{ padding: '8px', textAlign: 'right' }}><Text variant="bodySm" tone="subdued" as="span">Inventory</Text></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((product) => (
                <tr key={product.id} style={{ borderBottom: '1px solid var(--p-color-border-subdued)' }}>
                  <td style={{ padding: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Thumbnail
                        source={product.imageUrl || ''}
                        alt={product.title}
                        size="small"
                      />
                      <Text variant="bodyMd" fontWeight="bold" as="span">
                        {product.title}
                      </Text>
                    </div>
                  </td>
                  <td style={{ padding: '8px', textAlign: 'right' }}>
                    <Text variant="bodyMd" as="span">{product.totalSold}</Text>
                  </td>
                  <td style={{ padding: '8px', textAlign: 'right' }}>
                    <Text variant="bodyMd" as="span">{formatCurrency(product.totalSales)}</Text>
                  </td>
                  <td style={{ padding: '8px', textAlign: 'right' }}>
                    <Text variant="bodyMd" as="span">{product.inventoryCount}</Text>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Text variant="bodyMd" tone="subdued" as="p">No product data available</Text>
        )}
      </div>
    </Card>
  );
}
