export type NavSection =
  | 'dashboard'
  | 'customers'
  | 'products'
  | 'sales'
  | 'subscriptions'
  | 'whatsapp'
  | 'payments'
  | 'invoices'
  | 'reports'
  | 'analytics'
  | 'calendar'
  | 'inventory'
  | 'settings'
  | 'backup'
  | 'customer-profile'
  | 'create-customer'
  | 'invoice-settings'
  | 'admin-profile';

export interface ServiceAccount {
  id: string;
  email: string;
  platform: string;
  totalSlots: number;
  usedSlots: number;
  assignedCustomers: { id: string; name: string }[];
  renewalDate: string;
  subscriptionStartDate?: string;
  subscriptionEndDate?: string;
  status: 'Active' | 'Suspended' | 'Expired';
  cost?: number;
  notes?: string;
}

export type CurrencySymbol = '৳' | '$' | '€' | '£';

export interface Customer {
  id: string;
  name: string;
  type: 'Customer' | 'Supplier';
  phones: string[];
  emails: string[];
  facebook?: string;
  youtube?: string;
  website?: string;
  address?: string;
  notes?: string;

  totalOrders: number;
  totalSpent: number;
  dueAmount: number;
  status: 'Active' | 'Due' | 'Inactive';
  avatarUrl?: string;
  initials: string;
  createdAt: string;
}

export interface SubscriptionItem {
  id: string;
  customerId: string;
  customerName?: string;
  service: string;
  plan: string;
  activationDate: string;
  renewalDate: string;
  amount: number;
  paidAmount?: number;
  dueAmount?: number;
  status: 'ACTIVE' | 'DUE SOON' | 'EXPIRED' | 'CANCELLED';
  serviceAccountId?: string;
  assignedEmail?: string;
  supplierId?: string;
  supplierName?: string;
}



export interface PurchaseHistoryItem {
  id: string;
  customerId: string;
  productName: string;
  purchaseDate: string;
  amount: number;
  paymentMethod: string;
}

export interface ActivityTimelineItem {
  id: string;
  customerId: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'payment' | 'renewal' | 'account' | 'order';
}

export interface OrderItem {
  id: string;
  customerName: string;
  customerId: string;
  productName: string;
  amount: number;
  paidAmount?: number;
  dueAmount?: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid' | 'Refunded';
  deliveryStatus: 'Completed' | 'Pending' | 'Processing' | 'Cancelled' | 'Shipped';
  date: string;
  type?: string;
  expireDate?: string;
  productIcon?: string;
  productLink?: string;
  accountDetails?: string;
  assignedEmail?: string;
  supplierId?: string;
  supplierName?: string;
}

export interface InvoiceItem {
  id: string;
  orderId?: string;
  customerId: string;
  customerName?: string;
  customerAddress?: string;
  invoiceNumber: string;
  items: { name: string; qty: number; price: number; details?: string }[];
  subtotal: number;
  discount?: number;
  dueDate?: string;
  tax: number;
  total: number;
  status: 'PAID' | 'UNPAID' | 'PARTIAL';
  notes?: string;
  shareToken: string;
  createdAt: string;
}

export interface PaymentItem {
  id: string;
  customerName: string;
  customerId: string;
  avatarUrl?: string;
  amount: number;
  date: string;
  status: 'Paid' | 'Partial' | 'Failed';
  method?: string;
}

export interface FilterState {
  dateRange: string;
  customer: string;
  paymentStatus: string;
  saleType: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'alert' | 'success';
}

export interface CompanySettings {
  id?: number;
  company_name?: string;
  logo_url?: string;
  logo_height?: number;
  signature_url?: string;
  facebook_url?: string;
  youtube_url?: string;
  whatsapp_number?: string;
  invoice_notes?: string;
  theme_color?: string;
  bank_details?: string;
  due_payment_notice?: string;
  currency?: string;
  website_url?: string;
  company_phone?: string;
  company_tagline?: string;
  company_address?: string;
  invoice_title?: string;
  footer_text?: string;
  show_qr_code?: number;
  show_watermark?: number;
  show_logo?: number;
  show_tagline?: number;
  show_header_address?: number;
  show_header_phone?: number;
  show_bill_to?: number;
  show_payment_details?: number;
  show_email_column?: number;
  show_invoice_date?: number;
  show_due_date?: number;
  show_discount_row?: number;
  show_tax_row?: number;
  show_signature?: number;
  show_social_links?: number;
  bill_to_label?: string;
  payment_details_label?: string;
  show_item_description?: number;
  show_warranty_column?: number;
  warranty_label?: string;
  refund_policy_url?: string;
  watermark_url?: string;
  delivered_to_note?: string;
}

