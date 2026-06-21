export interface DashboardMetrics {
  summary: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    newCustomers: number;
    returningCustomers: number;
    returningRate: number;
    conversionRate: number;
  };
  revenue: Array<{ date: string; revenue: number }>;
  orders: {
    total: number;
    fulfilled: number;
    pending: number;
    cancelled: number;
    refunded: number;
  };
  customers: {
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    returningRate: number;
    topCustomers: CustomerSummary[];
  };
  products: ProductSummary[];
  conversion: {
    totalOrders: number;
    uniqueCustomers: number;
    rate: number;
  };
  geographic: Array<{ country: string; count: number }>;
}

export interface CustomerSummary {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  totalOrders: number;
  totalSpent: number;
  lifetimeValue: number;
}

export interface ProductSummary {
  id: string;
  title: string;
  totalSales: number;
  totalSold: number;
  inventoryCount: number;
  imageUrl: string | null;
}

export interface Order {
  id: string;
  orderNumber: number;
  email: string | null;
  currency: string;
  totalPrice: number;
  subtotalPrice: number;
  financialStatus: string;
  fulfillmentStatus: string;
  orderStatus: OrderStatus;
  createdAt: string;
  customer: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
  } | null;
  orderItems: OrderItem[];
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'FULFILLED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export interface OrderItem {
  id: string;
  title: string;
  quantity: number;
  price: number;
  totalPrice: number;
  sku: string | null;
}

export interface Product {
  id: string;
  title: string;
  description: string | null;
  vendor: string | null;
  productType: string;
  status: string;
  price: number;
  compareAtPrice: number | null;
  sku: string | null;
  inventoryCount: number;
  totalSales: number;
  totalSold: number;
  imageUrl: string | null;
  createdAt: string;
}

export interface Customer {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  city: string | null;
  country: string | null;
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  lifetimeValue: number;
  isReturning: boolean;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
  meta?: PaginatedResponse<T>['meta'];
}

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface FilterState {
  dateRange: DateRange;
  productId: string | null;
  customerId: string | null;
  orderStatus: string | null;
  country: string | null;
  channel: string | null;
}
