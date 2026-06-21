import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { productsApi, analyticsApi } from '@/api/endpoints';

interface UseProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export function useProducts(params: UseProductsParams = {}) {
  const { page = 1, limit = 20, search, status } = params;

  return useQuery({
    queryKey: ['products', { page, limit, search, status }],
    queryFn: () =>
      productsApi.getAll({
        page,
        limit,
        search: search || undefined,
        status: status || undefined,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useTopProducts(limit: number = 10) {
  return useQuery({
    queryKey: ['products', 'top', limit],
    queryFn: () => analyticsApi.getTopProducts({ limit }),
    staleTime: 30 * 1000,
  });
}

export function useLowestProducts(limit: number = 10) {
  return useQuery({
    queryKey: ['products', 'lowest', limit],
    queryFn: () => analyticsApi.getLowestProducts({ limit }),
    staleTime: 30 * 1000,
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: () => productsApi.getById(id),
    enabled: !!id,
  });
}
