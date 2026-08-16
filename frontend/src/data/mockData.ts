import { Customer, OrderItem, SubscriptionItem, PaymentItem, ServiceAccount } from '../types';

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'cust-1',
    name: 'Rahim Ahmed',
    type: 'Customer',
    phones: ['+8801711002233'],
    emails: ['rahim.ahmed@example.com'],
    facebook: 'https://facebook.com/rahim.ahmed',
    address: 'Gulshan-2, Dhaka, Bangladesh',
    totalOrders: 14,
    totalSpent: 45200,
    dueAmount: 0,
    status: 'Active',
    initials: 'RA',
    createdAt: '2026-01-15'
  },
  {
    id: 'cust-2',
    name: 'Tanvir Hossain',
    type: 'Customer',
    phones: ['+8801822334455'],
    emails: ['tanvir.dev@example.com'],
    address: 'Dhanmondi, Dhaka',
    totalOrders: 8,
    totalSpent: 28500,
    dueAmount: 3500,
    status: 'Due',
    initials: 'TH',
    createdAt: '2026-02-01'
  },
  {
    id: 'cust-3',
    name: 'Sadia Islam',
    type: 'Customer',
    phones: ['+8801933445566'],
    emails: ['sadia.creative@example.com'],
    address: 'Uttara Sector 7, Dhaka',
    totalOrders: 22,
    totalSpent: 89000,
    dueAmount: 0,
    status: 'Active',
    initials: 'SI',
    createdAt: '2025-11-20'
  },
  {
    id: 'cust-4',
    name: 'Digital Agency Pro',
    type: 'Customer',
    phones: ['+8801644556677'],
    emails: ['agency@msdigitalstore.com'],
    address: 'Banani C/A, Dhaka',
    totalOrders: 35,
    totalSpent: 185000,
    dueAmount: 12000,
    status: 'Due',
    initials: 'DA',
    createdAt: '2025-08-10'
  }
];

export const MOCK_ORDERS: OrderItem[] = [
  {
    id: 'ORD-1001',
    customerName: 'Rahim Ahmed',
    customerId: 'cust-1',
    productName: 'Canva Pro Enterprise (1 Year Lifetime)',
    amount: 1500,
    paidAmount: 1500,
    dueAmount: 0,
    paymentStatus: 'Paid',
    deliveryStatus: 'Completed',
    date: '2026-08-10',
    expireDate: '2027-08-10',
    accountDetails: 'Slot #3 allocated'
  },
  {
    id: 'ORD-1002',
    customerName: 'Tanvir Hossain',
    customerId: 'cust-2',
    productName: 'ChatGPT Plus Shared Slot (Profile 2)',
    amount: 2500,
    paidAmount: 1000,
    dueAmount: 1500,
    paymentStatus: 'Partial',
    deliveryStatus: 'Completed',
    date: '2026-08-14',
    expireDate: '2026-09-14',
    accountDetails: 'openai_slot_2@msdigital.com'
  },
  {
    id: 'ORD-1003',
    customerName: 'Sadia Islam',
    customerId: 'cust-3',
    productName: 'Adobe Creative Cloud All Apps (12 Months)',
    amount: 14500,
    paidAmount: 14500,
    dueAmount: 0,
    paymentStatus: 'Paid',
    deliveryStatus: 'Completed',
    date: '2026-08-01',
    expireDate: '2027-08-01'
  }
];

export const MOCK_SUBSCRIPTIONS: SubscriptionItem[] = [
  {
    id: 'SUB-201',
    customerId: 'cust-1',
    customerName: 'Rahim Ahmed',
    service: 'ChatGPT Plus Team Account',
    plan: 'Monthly Subscription',
    activationDate: '2026-08-01',
    renewalDate: '2026-09-01',
    amount: 2200,
    paidAmount: 2200,
    dueAmount: 0,
    status: 'ACTIVE'
  },
  {
    id: 'SUB-202',
    customerId: 'cust-2',
    customerName: 'Tanvir Hossain',
    service: 'Cursor AI Pro License',
    plan: 'Annual Renewal',
    activationDate: '2026-08-12',
    renewalDate: '2026-08-20',
    amount: 3500,
    status: 'DUE SOON'
  },
  {
    id: 'SUB-203',
    customerId: 'cust-4',
    customerName: 'Digital Agency Pro',
    service: 'Midjourney Mega Plan 30h GPU',
    plan: 'Monthly Team',
    activationDate: '2026-07-15',
    renewalDate: '2026-08-15',
    amount: 4500,
    status: 'EXPIRED'
  }
];

export const MOCK_PAYMENTS: PaymentItem[] = [
  {
    id: 'PAY-501',
    customerName: 'Rahim Ahmed',
    customerId: 'cust-1',
    amount: 1500,
    date: '2026-08-10',
    status: 'Paid',
    method: 'bKash'
  },
  {
    id: 'PAY-502',
    customerName: 'Tanvir Hossain',
    customerId: 'cust-2',
    amount: 1000,
    date: '2026-08-14',
    status: 'Paid',
    method: 'Nagad'
  },
  {
    id: 'PAY-503',
    customerName: 'Sadia Islam',
    customerId: 'cust-3',
    amount: 14500,
    date: '2026-08-01',
    status: 'Paid',
    method: 'Bank Transfer'
  }
];

export const MOCK_SERVICE_ACCOUNTS: ServiceAccount[] = [
  {
    id: 'acc-1',
    email: 'chatgpt_master_1@msdigitalstore.com',
    platform: 'ChatGPT Plus (Shared 5-User)',
    totalSlots: 5,
    usedSlots: 4,
    assignedCustomers: [
      { id: 'cust-1', name: 'Rahim Ahmed' },
      { id: 'cust-2', name: 'Tanvir Hossain' }
    ],
    renewalDate: '2026-09-01',
    status: 'Active',
    cost: 2000
  },
  {
    id: 'acc-2',
    email: 'canva_team_ent@msdigitalstore.com',
    platform: 'Canva Enterprise Team',
    totalSlots: 50,
    usedSlots: 42,
    assignedCustomers: [
      { id: 'cust-1', name: 'Rahim Ahmed' },
      { id: 'cust-3', name: 'Sadia Islam' }
    ],
    renewalDate: '2027-01-01',
    status: 'Active',
    cost: 15000
  }
];
