import React, { useState, useEffect } from 'react';
import { InvoiceTemplate } from './InvoiceTemplate';
import { OrderItem, Customer, CurrencySymbol } from '../types';
import { fetchWithAuth } from '../utils/api';

interface PublicInvoiceViewProps {
  invoiceId?: string;
  currency?: CurrencySymbol;
}

export const PublicInvoiceView: React.FC<PublicInvoiceViewProps> = ({ invoiceId, currency = '৳' }) => {
  const [data, setData] = useState<OrderItem | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let id = invoiceId;
    if (!id) {
      const parts = window.location.pathname.split('/');
      id = parts[parts.length - 1];
    }
    
    if (!id) {
      setError('Invalid invoice ID');
      setLoading(false);
      return;
    }

    fetchWithAuth(`/api/invoice-data/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('Invoice not found');
        return res.json();
      })
      .then(resData => {
        const product = resData.data;
        const type = resData.type;
        
        const totalAmount = Number(product.amount || 0);
        const rawPaid = product.paid_amount !== undefined && product.paid_amount !== null ? product.paid_amount : product.paidAmount;
        const rawDue = product.due_amount !== undefined && product.due_amount !== null ? product.due_amount : product.dueAmount;

        let paidAmount = rawPaid !== undefined && rawPaid !== null ? Number(rawPaid) : (type === 'subscription' && (product.subscription_status === 'ACTIVE' || product.status === 'ACTIVE') ? totalAmount : 0);
        let dueAmount = rawDue !== undefined && rawDue !== null ? Number(rawDue) : (type === 'subscription' && (product.subscription_status === 'ACTIVE' || product.status === 'ACTIVE') ? 0 : totalAmount);

        // Accurate Payment Status Determination
        let computedPaymentStatus: 'Paid' | 'Partial' | 'Unpaid' = 'Unpaid';
        if (dueAmount === 0 || paidAmount >= totalAmount || product.subscription_status === 'ACTIVE' || product.status === 'ACTIVE' || product.payment_status === 'Paid') {
          computedPaymentStatus = 'Paid';
        } else if (paidAmount > 0) {
          computedPaymentStatus = 'Partial';
        } else {
          computedPaymentStatus = 'Unpaid';
        }

        const inventorySlot = product.inventory_slot_email || product.assignedEmail || '';
        const loginEmail = product.assigned_email || '';
        const supplierName = product.supplier_name || product.supplierName || '';

        // Map to OrderItem structure for InvoiceTemplate
        const mappedData: OrderItem = {
          id: product.id,
          customerId: product.customer_id,
          customerName: product.customer_name || product.name || 'Customer Name',
          productName: product.service_name || product.productName || 'Product',
          amount: totalAmount,
          paidAmount: paidAmount,
          dueAmount: dueAmount,
          paymentStatus: computedPaymentStatus,
          date: type === 'subscription' ? product.activation_date : product.date,
          deliveryStatus: type === 'subscription' ? 'Completed' : product.delivery_status,
          type: type === 'subscription' ? (product.plan || 'SUBSCRIPTION') : 'ORDER',
          expireDate: type === 'subscription' ? product.renewal_date : undefined,
          productIcon: product.productIcon,
          productLink: product.productLink,
          accountDetails: loginEmail,
          assignedEmail: inventorySlot,
          supplierName: supplierName
        };
        
        const contacts = resData.contacts || [];
        const phones = contacts.filter((c: any) => c.contact_type === 'phone').map((c: any) => c.contact_value);
        const emails = contacts.filter((c: any) => c.contact_type === 'email').map((c: any) => c.contact_value);

        const mappedCustomer: Customer = {
          id: product.customer_id,
          name: product.customer_name || product.name,
          type: product.customer_type || product.type || 'Customer',
          facebook: product.facebook,
          youtube: product.youtube,
          website: product.website,
          address: product.customer_address || product.address,
          notes: product.notes,
          status: product.customer_status || 'Active',
          initials: product.initials || '',
          totalOrders: 1,
          totalSpent: paidAmount,
          dueAmount: dueAmount,
          phones: phones,
          emails: emails,
          avatarUrl: product.customer_avatar_url || product.avatar_url,
          createdAt: product.created_at || new Date().toISOString()
        };

        setData(mappedData);
        setCustomer(mappedCustomer);
        setCompanySettings(resData.companySettings);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [invoiceId]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 font-sans font-medium text-slate-600">Loading invoice...</div>;
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 text-rose-600 font-bold text-xl">
        {error || 'Invoice not found'}
      </div>
    );
  }

  return <InvoiceTemplate order={data} customer={customer} companySettings={companySettings} currency={companySettings?.currency || currency} />;
};
export default PublicInvoiceView;
