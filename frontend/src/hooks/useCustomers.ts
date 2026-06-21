import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { customersApi } from '@/api/endpoints';

interface UseCustomersParams {
  page?: number;
  limit?: number;
  search?: string;
}

export function useCustomers(params: UseCustomersParams = {}) {
  const { page = 1, limit = 20, search } = params;

  return useQuery({
    queryKey: ['customers', { page, limit, search }],
    queryFn: () =>
      customersApi.getAll({
        page,
        limit,
        search: search || undefined,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useCustomer(id: string) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => customersApi.getById(id),
    enabled: !!id,
  });
}

export function useLifetimeValue() {
  return useQuery({
    queryKey: ['customers', 'lifetime-value'],
    queryFn: () => customersApi.getLifetimeValue(),
    staleTime: 5 * 60 * 1000,
  });
}

export function usePurchaseFrequency() {
  return useQuery({
    queryKey: ['customers', 'purchase-frequency'],
    queryFn: () => customersApi.getPurchaseFrequency(),
    staleTime: 5 * 60 * 1000,
  });
}
