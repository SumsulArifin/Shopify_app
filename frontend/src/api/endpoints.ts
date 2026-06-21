import apiClient from './client';
import type {
  ApiResponse,
  DashboardMetrics,
  Order,
  Product,
  Customer,
  PaginatedResponse,
  DateRange,
  FilterState,
} from '@/types';

export const analyticsApi = {
  getDashboard: (params?: { startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<DashboardMetrics>>('/analytics/dashboard', { params }).then((r) => r.data.data),

  getRevenue: (params?: { startDate?: string; endDate?: string; period?: string }) =>
    apiClient.get<ApiResponse<{ revenue: Array<{ date: string; revenue: number }> }>>('/analytics/revenue', { params }).then((r) => r.data.data),

  getOrdersAnalytics: (params?: { startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<{ total: number; fulfilled: number; pending: number; cancelled: number; refunded: number }>>('/analytics/orders', { params }).then((r) => r.data.data),

  getCustomersAnalytics: (params?: { startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<{
      totalCustomers: number;
      newCustomers: number;
      returningCustomers: number;
      returningRate: number;
      topCustomers: Array<{ id: string; firstName: string | null; lastName: string | null; email: string | null; totalOrders: number; totalSpent: number }>;
    }>>('/analytics/customers', { params }).then((r) => r.data.data),

  getTopProducts: (params?: { limit?: number; startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<Array<{ id: string; title: string; totalSales: number; totalSold: number; inventoryCount: number; imageUrl: string | null }>>>('/analytics/products/top', { params }).then((r) => r.data.data),

  getLowestProducts: (params?: { limit?: number; startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<Array<{ id: string; title: string; totalSales: number; totalSold: number; inventoryCount: number; imageUrl: string | null }>>>('/analytics/products/lowest', { params }).then((r) => r.data.data),

  getConversion: (params?: { startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<{ totalOrders: number; uniqueCustomers: number; rate: number }>>('/analytics/conversion', { params }).then((r) => r.data.data),

  getGeographic: (params?: { startDate?: string; endDate?: string }) =>
    apiClient.get<ApiResponse<Array<{ country: string; count: number }>>>('/analytics/geographic', { params }).then((r) => r.data.data),
};

export const ordersApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; search?: string; startDate?: string; endDate?: string }) =>
    apiClient.get<PaginatedResponse<Order>>('/orders', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Order>>(`/orders/${id}`).then((r) => r.data.data),
};

export const productsApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    apiClient.get<PaginatedResponse<Product>>('/products', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Product>>(`/products/${id}`).then((r) => r.data.data),
};

export const customersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    apiClient.get<PaginatedResponse<Customer>>('/customers', { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Customer>>(`/customers/${id}`).then((r) => r.data.data),

  getLifetimeValue: () =>
    apiClient.get<ApiResponse<{ total: number; average: number }>>('/customers/lifetime-value').then((r) => r.data.data),

  getPurchaseFrequency: () =>
    apiClient.get<ApiResponse<Record<string, number>>>('/customers/purchase-frequency').then((r) => r.data.data),
};

export const authApi = {
  getInstallUrl: (shop: string) =>
    apiClient.get<ApiResponse<{ installUrl: string }>>('/auth/install', { params: { shop } }).then((r) => r.data.data),

  verifyToken: () =>
    apiClient.get<ApiResponse<{ valid: boolean; user: { id: string; email: string; name: string } }>>('/auth/verify').then((r) => r.data.data),
};
