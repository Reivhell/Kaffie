export type CategoryIconKey =
  | 'hot-coffee'
  | 'cup-coffee'
  | 'cold-coffee'
  | 'tea'
  | 'dessert';

export type DrinkSize = 'Kecil' | 'Reguler' | 'Besar';

export type MenuSortOption = 'default' | 'price_asc' | 'price_desc' | 'discount_desc';

export type PaymentMethod = 'tunai' | 'qris';
export type PaymentStatus = 'unpaid' | 'paid';
export type OrderStatus =
  | 'pending_payment'
  | 'processing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type StaffRole = 'cashier' | 'admin';

export interface CategoryRecord {
  id: string;
  name: string;
  iconKey: CategoryIconKey;
  sortOrder: number;
  active: boolean;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface MenuItemRecord {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  tags: string[];
  price: number; // Rupiah integer
  discountPercent: number; // 0-90
  image: string;
  available: boolean;
  origin?: string;
  calories?: number;
  caffeine?: string;
  sortOrder: number;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface CartItem {
  cartKey: string;
  item: MenuItemRecord;
  size: DrinkSize;
  milk: string;
  quantity: number;
  note: string;
  unitPrice: number;
  originalUnitPrice: number;
}

export interface OrderItemLine {
  itemId: string;
  name: string;
  categoryId: string;
  image: string;
  size: string;
  milk: string;
  quantity: number;
  note: string;
  originalUnitPrice: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  tableNumber: string;
  items: OrderItemLine[];
  note: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  originalTotal: number;
  savings: number;
  subtotal: number;
  cancelReason?: string;
  handledByEmail?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StaffUserRecord {
  id: string;
  uid: string;
  username: string;
  authEmail: string;
  displayName: string;
  role: StaffRole;
  active: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface Testimonial {
  id: string;
  rating: number;
  quote: string;
  author: string;
  role: string;
  avatar: string;
}

export interface CafeLocation {
  id: string;
  name: string;
  address: string;
  city: string;
  hours: string;
  phone: string;
  features: string[];
}

export type InfoModalType = 'about' | 'locations' | 'privacy' | 'terms' | 'cookies' | null;

export type AppView =
  | 'customer-home'
  | 'customer-menu'
  | 'customer-checkout'
  | 'customer-order-status'
  | 'staff-login'
  | 'cashier-dashboard'
  | 'admin-dashboard';

export interface SalesReportSummary {
  totalRevenue: number;
  completedCount: number;
  cancelledCount: number;
  averageOrderValue: number;
  cashRevenue: number;
  cashCount: number;
  qrisRevenue: number;
  qrisCount: number;
  dailySeries: Array<{ date: string; label: string; revenue: number; orders: number }>;
  topItems: Array<{ itemId: string; name: string; quantity: number; revenue: number }>;
}
