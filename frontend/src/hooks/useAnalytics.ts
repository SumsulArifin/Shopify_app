import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/api/endpoints';
import type { Period } from '@/utils/date-helpers';
import { getPeriodRange } from '@/utils/date-helpers';

export function useDashboard(period: Period = '30days') {
  const range = getPeriodRange(period);

  return useQuery({
    queryKey: ['analytics', 'dashboard', range],
    queryFn: () => analyticsApi.getDashboard(range),
    staleTime: 2 * 60 * 1000,
  });
}

export function useRevenue(period: Period = '30days') {
  const range = getPeriodRange(period);

  return useQuery({
    queryKey: ['analytics', 'revenue', period, range],
    queryFn: () => analyticsApi.getRevenue({ ...range, period }),
    staleTime: 2 * 60 * 1000,
  });
}

export function useOrdersAnalytics(period: Period = '30days') {
  const range = getPeriodRange(period);

  return useQuery({
    queryKey: ['analytics', 'orders', range],
    queryFn: () => analyticsApi.getOrdersAnalytics(range),
    staleTime: 2 * 60 * 1000,
  });
}

export function useCustomersAnalytics(period: Period = '30days') {
  const range = getPeriodRange(period);

  return useQuery({
    queryKey: ['analytics', 'customers', range],
    queryFn: () => analyticsApi.getCustomersAnalytics(range),
    staleTime: 2 * 60 * 1000,
  });
}

export function useTopProducts(limit = 10) {
  return useQuery({
    queryKey: ['analytics', 'products', 'top', limit],
    queryFn: () => analyticsApi.getTopProducts({ limit }),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLowestProducts(limit = 10) {
  return useQuery({
    queryKey: ['analytics', 'products', 'lowest', limit],
    queryFn: () => analyticsApi.getLowestProducts({ limit }),
    staleTime: 5 * 60 * 1000,
  });
}

export function useConversion(period: Period = '30days') {
  const range = getPeriodRange(period);

  return useQuery({
    queryKey: ['analytics', 'conversion', range],
    queryFn: () => analyticsApi.getConversion(range),
    staleTime: 5 * 60 * 1000,
  });
}

export function useGeographic(period: Period = '30days') {
  const range = getPeriodRange(period);

  return useQuery({
    queryKey: ['analytics', 'geographic', range],
    queryFn: () => analyticsApi.getGeographic(range),
    staleTime: 5 * 60 * 1000,
  });
}
