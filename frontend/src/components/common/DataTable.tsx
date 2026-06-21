import {
  IndexTable,
  Card,
  Text,
  Pagination,
  SkeletonBodyText,
  EmptyState,
  Box,
} from '@shopify/polaris';
import type { IndexTableProps } from '@shopify/polaris';

interface Column {
  title: string;
  key: string;
  render: (item: any) => React.ReactNode;
  sortable?: boolean;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  loading?: boolean;
  total?: number;
  page?: number;
  limit?: number;
  onPageChange?: (page: number) => void;
  onSortChange?: (key: string, direction: 'asc' | 'desc') => void;
  emptyTitle?: string;
  emptyDescription?: string;
  sortColumn?: string;
  sortDirection?: 'asc' | 'desc';
}

export function DataTable({
  columns,
  data,
  loading,
  total = 0,
  page = 1,
  limit = 20,
  onPageChange,
  onSortChange,
  emptyTitle = 'No data found',
  emptyDescription = 'No records match your criteria.',
}: DataTableProps) {
  if (loading) {
    return (
      <Card padding="400">
        <SkeletonBodyText lines={10} />
      </Card>
    );
  }

  if (!data.length) {
    return (
      <Card padding="400">
        <EmptyState heading={emptyTitle} image="">
          <Text variant="bodyMd" tone="subdued" as="p">
            {emptyDescription}
          </Text>
        </EmptyState>
      </Card>
    );
  }

  const totalPages = Math.ceil(total / limit);

  const resourceName = {
    singular: 'record',
    plural: 'records',
  };

  return (
    <Card padding="0">
      <div style={{ overflowX: 'auto' }}>
        <IndexTable
          resourceName={resourceName}
          itemCount={data.length}
          headings={columns.map((col) => ({
            title: col.title,
            alignment: 'start',
            hidden: false,
          }))}
          selectable={false}
          pagination={false}
        >
          {data.map((item, index) => (
            <IndexTable.Row id={item.id || index.toString()} key={item.id || index} position={index}>
              {columns.map((col) => (
                <IndexTable.Cell key={col.key}>
                  {col.render(item)}
                </IndexTable.Cell>
              ))}
            </IndexTable.Row>
          ))}
        </IndexTable>
      </div>
      {totalPages > 1 && (
        <Box padding="400" borderBlockStartWidth="025" borderColor="border">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Pagination
              label={`Page ${page} of ${totalPages}`}
              hasPrevious={page > 1}
              onPrevious={() => onPageChange?.(page - 1)}
              hasNext={page < totalPages}
              onNext={() => onPageChange?.(page + 1)}
            />
          </div>
        </Box>
      )}
    </Card>
  );
}
