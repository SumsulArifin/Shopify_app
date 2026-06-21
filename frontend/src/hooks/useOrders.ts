import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { ordersApi } from '@/api/endpoints';
import type { OrderStatus } from '@/types';

interface UseOrdersParams {
  page?: number;
  limit?: number;
  status?: OrderStatus | null;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export function useOrders(params: UseOrdersParams = {}) {
  const { page = 1, limit = 20, status, search, startDate, endDate } = params;

  return useQuery({
    queryKey: ['orders', { page, limit, status, search, startDate, endDate }],
    queryFn: () =>
      ordersApi.getAll({
        page,
        limit,
        status: status || undefined,
        search: search || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: () => ordersApi.getById(id),
    enabled: !!id,
  });
}
