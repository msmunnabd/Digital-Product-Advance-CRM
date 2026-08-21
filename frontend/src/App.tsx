import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { fetchWithAuth } from './utils/api';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MOCK_CUSTOMERS, MOCK_ORDERS, MOCK_SUBSCRIPTIONS, MOCK_PAYMENTS, MOCK_SERVICE_ACCOUNTS } from './data/mockData';



// Code-Splitting: Lazy load major views for faster initial load
const DashboardView = lazy(() => import('./components/DashboardView').then(m => ({ default: m.DashboardView })));
const CustomersView = lazy(() => import('./components/CustomersView').then(m => ({ default: m.CustomersView })));
const CustomerProfileView = lazy(() => import('./components/CustomerProfileView').then(m => ({ default: m.CustomerProfileView })));
const CreateCustomerView = lazy(() => import('./components/CreateCustomerModal').then(m => ({ default: m.CreateCustomerView })));
const OrdersView = lazy(() => import('./components/OrdersView').then(m => ({ default: m.OrdersView })));
const SubscriptionsView = lazy(() => import('./components/SubscriptionsView').then(m => ({ default: m.SubscriptionsView })));
const InvoicesView = lazy(() => import('./components/InvoicesView').then(m => ({ default: m.InvoicesView })));
const ReportsView = lazy(() => import('./components/ReportsView').then(m => ({ default: m.ReportsView })));
const SettingsView = lazy(() => import('./components/SettingsView').then(m => ({ default: m.SettingsView })));
const InvoiceSettingsView = lazy(() => import('./components/InvoiceSettingsView').then(m => ({ default: m.InvoiceSettingsView })));
const AnalyticsView = lazy(() => import('./components/AnalyticsView').then(m => ({ default: m.AnalyticsView })));
const ProductCatalogView = lazy(() => import('./components/ProductCatalogView').then(m => ({ default: m.ProductCatalogView })));
const CalendarView = lazy(() => import('./components/CalendarView').then(m => ({ default: m.CalendarView })));
const BackupView = lazy(() => import('./components/BackupView').then(m => ({ default: m.BackupView })));
const InventoryView = lazy(() => import('./components/InventoryView').then(m => ({ default: m.InventoryView })));
const WhatsAppView = lazy(() => import('./components/WhatsAppView').then(m => ({ default: m.WhatsAppView })));
const AdminProfileView = lazy(() => import('./components/AdminProfileView').then(m => ({ default: m.AdminProfileView })));

import { NotificationDrawer } from './components/NotificationDrawer';
import { QuickActionModal } from './components/QuickActionModal';
import { AddPaymentModal } from './components/AddPaymentModal';
import { PublicInvoiceView } from './components/PublicInvoiceView';
import LoginView from './components/LoginView';
import { ClickGlowEffect } from './components/ClickGlowEffect';
import { GorgeousLoader } from './components/GorgeousLoader';

import {
  Customer,
  OrderItem,
  PaymentItem,
  PurchaseHistoryItem,
  ActivityTimelineItem,
  SubscriptionItem,
  ServiceAccount,
  NavSection,
  CurrencySymbol,
} from './types';

// Sleek loading skeleton for lazy-loaded views
const PageLoader = () => (
  <GorgeousLoader message="Loading module workspace..." subMessage="Please wait a moment..." />
);

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [adminUsername, setAdminUsername] = useState<string>('');
  const [isInitializingAuth, setIsInitializingAuth] = useState<boolean>(true);
  const [currentSection, setCurrentSection] = useState<NavSection>('dashboard');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [purchases, setPurchases] = useState<PurchaseHistoryItem[]>([]);
  const [activities, setActivities] = useState<ActivityTimelineItem[]>([]);
  const [serviceAccounts, setServiceAccounts] = useState<ServiceAccount[]>([]);
  const [currency, setCurrency] = useState<CurrencySymbol>('৳');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState<boolean>(false);
  const [isAddPaymentModalOpen, setIsAddPaymentModalOpen] = useState<boolean>(false);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchCompanySettings = async () => {
    try {
      const res = await fetchWithAuth('/api/company-settings').catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        setCompanySettings(data);
        if (data.currency) setCurrency(data.currency);
        
        // Update document title dynamically
        const compName = data.company_name || 'MS Digital Store';
        document.title = `${compName} CRM`;

        // Update favicon dynamically
        if (data.logo_url) {
          let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.getElementsByTagName('head')[0].appendChild(link);
          }
          link.type = 'image/png';
          link.href = data.logo_url;
        }
      }
    } catch (err) {
      console.error('Error fetching company settings:', err);
    }
  };

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  // Apply dark mode class to html
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Auth Initialization
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setIsInitializingAuth(false);
        return;
      }
      
      try {
        const res = await fetchWithAuth('/api/verify-token', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.valid) {
          setIsAuthenticated(true);
          setAdminUsername(data.user.username);
        } else {
          localStorage.removeItem('adminToken');
        }
      } catch (err) {
        console.error('Auth verification failed', err);
      } finally {
        setIsInitializingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const handleLoginSuccess = (token: string, username: string) => {
    localStorage.setItem('adminToken', token);
    setIsAuthenticated(true);
    setAdminUsername(username);
    fetchAllData();
    fetchCompanySettings();
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setIsAuthenticated(false);
    setAdminUsername('');
    setToastMessage('Signed out successfully.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchAllData = async () => {
    try {
      fetchCompanySettings();
      const [custRes, ordRes, subRes, payRes, accRes] = await Promise.all([
        fetchWithAuth('/api/customers').catch(() => null),
        fetchWithAuth('/api/orders').catch(() => null),
        fetchWithAuth('/api/subscriptions').catch(() => null),
        fetchWithAuth('/api/payments').catch(() => null),
        fetchWithAuth('/api/service-accounts').catch(() => null)
      ]);
      
      if (custRes && custRes.ok) {
        const custData = await custRes.json();
        if (Array.isArray(custData) && custData.length > 0) {
          setCustomers(custData);
          setSelectedCustomer(prev => {
            if (!prev) return custData[0];
            const match = custData.find((c: any) => c.id === prev.id);
            return match || custData[0];
          });
        } else {
          setCustomers(MOCK_CUSTOMERS);
          setSelectedCustomer(MOCK_CUSTOMERS[0]);
        }
      } else {
        setCustomers(MOCK_CUSTOMERS);
        setSelectedCustomer(MOCK_CUSTOMERS[0]);
      }
      
      if (ordRes && ordRes.ok) {
        const data = await ordRes.json();
        setOrders(Array.isArray(data) && data.length > 0 ? data : MOCK_ORDERS);
      } else {
        setOrders(MOCK_ORDERS);
      }
      
      if (subRes && subRes.ok) {
        const data = await subRes.json();
        setSubscriptions(Array.isArray(data) && data.length > 0 ? data : MOCK_SUBSCRIPTIONS);
      } else {
        setSubscriptions(MOCK_SUBSCRIPTIONS);
      }
      
      if (payRes && payRes.ok) {
        const data = await payRes.json();
        setPayments(Array.isArray(data) && data.length > 0 ? data : MOCK_PAYMENTS);
      } else {
        setPayments(MOCK_PAYMENTS);
      }
      
      if (accRes && accRes.ok) {
        const data = await accRes.json();
        setServiceAccounts(Array.isArray(data) && data.length > 0 ? data : MOCK_SERVICE_ACCOUNTS);
      } else {
        setServiceAccounts(MOCK_SERVICE_ACCOUNTS);
      }
      
    } catch (err) {
      console.warn('Error fetching live data, using demo dataset:', err);
      setCustomers(MOCK_CUSTOMERS);
      setSelectedCustomer(MOCK_CUSTOMERS[0]);
      setOrders(MOCK_ORDERS);
      setSubscriptions(MOCK_SUBSCRIPTIONS);
      setPayments(MOCK_PAYMENTS);
      setServiceAccounts(MOCK_SERVICE_ACCOUNTS);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData();
    }
  }, [isAuthenticated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const unreadAlertsCount = useMemo(() => {
    let count = 0;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Expiring/Expired Subscriptions (<= 5 days)
    subscriptions.forEach(sub => {
      if (!sub.renewalDate || sub.renewalDate === '-' || sub.renewalDate === 'N/A') return;
      const rDate = new Date(sub.renewalDate);
      if (isNaN(rDate.getTime())) return;
      const targetDate = new Date(rDate.getFullYear(), rDate.getMonth(), rDate.getDate());
      const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 5) count++;
    });

    // Customer Due Balances
    customers.forEach(c => {
      if (Number(c.dueAmount || 0) > 0) count++;
    });

    // Inventory Low/Full Slots
    serviceAccounts.forEach(acc => {
      const total = Number(acc.totalSlots || 0);
      const used = Number(acc.usedSlots || 0);
      const available = total - used;
      if (total > 0 && available <= 1) count++;
    });

    return count;
  }, [subscriptions, customers, serviceAccounts]);

  const handleNavigate = (section: NavSection, customerId?: string) => {
    if (customerId) {
      const found = customers.find((c) => c.id === customerId);
      if (found) setSelectedCustomer(found);
    }
    setCurrentSection(section);
  };

  const [selectedProductId, setSelectedProductId] = useState<string | undefined>(undefined);

  const handleOpenCustomerModal = (customer: Customer, productId?: string) => {
    setSelectedCustomer(customer);
    setSelectedProductId(productId);
    setCurrentSection('customer-profile');
  };

  const handleSaveNewCustomer = async (newCust: Customer) => {
    try {
      const res = await fetchWithAuth('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCust)
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Server error' }));
        throw new Error(errorData.error || 'Failed to save customer');
      }
      await fetchAllData();
      setSelectedCustomer(newCust);
      setCurrentSection('customers');
      showToast(`Successfully created profile for ${newCust.name}`);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save customer: ' + err.message);
      alert('Failed to save customer: ' + err.message);
    }
  };

  const handleUpdateCustomer = async (updatedCust: Customer) => {
    try {
      const res = await fetchWithAuth(`/api/customers/${updatedCust.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedCust)
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Server error' }));
        throw new Error(errorData.error || 'Failed to update customer');
      }
      await fetchAllData();
      setSelectedCustomer(updatedCust);
      setCurrentSection('customers');
      showToast(`Successfully updated profile for ${updatedCust.name}`);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to update customer: ' + err.message);
      alert('Failed to update customer: ' + err.message);
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      await fetchWithAuth(`/api/customers/${id}`, {
        method: 'DELETE'
      });
      await fetchAllData();
      setSelectedCustomer(null);
      setSelectedProductId(undefined);
      setCurrentSection('customers');
      showToast('Customer deleted successfully');
    } catch (err) {
      console.error(err);
      showToast('Failed to delete customer');
    }
  };

  const handleBulkDeleteCustomers = async (ids: string[]) => {
    try {
      await fetchWithAuth(`/api/customers/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids })
      });
      await fetchAllData();
      showToast('Customers deleted successfully');
    } catch (err) {
      console.error(err);
      showToast('Failed to delete customers');
    }
  };

  const handleAddOrder = async (newOrder: OrderItem) => {
    try {
      await fetchWithAuth('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder)
      });
      // Also create a payment record
      const newPmt = {
        id: `pmt-${Date.now()}`,
        customerId: newOrder.customerId,
        amount: newOrder.amount,
        method: 'Online Card',
        status: 'Paid',
        date: newOrder.date,
      };
      await fetchWithAuth('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPmt)
      });
      await fetchAllData();
      showToast(`New sale recorded: ${newOrder.id}`);
    } catch (err) {
      console.error(err);
      showToast('Failed to save order');
    }
  };

  const handleSendReminder = (customerId: string) => {
    const found = customers.find((c) => c.id === customerId);
    showToast(
      `Payment reminder email & SMS sent to ${found ? found.name : 'Customer'}`
    );
  };

  const handleAddServiceAccount = async (acc: ServiceAccount) => {
    try {
      await fetchWithAuth('/api/service-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(acc)
      });
      await fetchAllData();
      showToast('Service account added');
    } catch (err) {
      console.error(err);
      showToast('Failed to add service account');
    }
  };

  const handleUpdateServiceAccount = async (updatedAcc: ServiceAccount) => {
    try {
      await fetchWithAuth(`/api/service-accounts/${updatedAcc.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedAcc)
      });
      await fetchAllData();
      showToast('Service account updated');
    } catch (err) {
      console.error(err);
      showToast('Failed to update service account');
    }
  };

  // If path starts with /invoice/, show public invoice view
  if (window.location.pathname.startsWith('/invoice/')) {
    const pathParts = window.location.pathname.split('/');
    const invoiceId = pathParts[pathParts.length - 1];
    return <PublicInvoiceView invoiceId={invoiceId} currency={currency} />;
  }

  // If still checking auth
  if (isInitializingAuth) {
    return (
      <GorgeousLoader 
        size="fullscreen" 
        message="Starting MS Digital Store CRM..." 
        subMessage="Connecting to cloud database..." 
      />
    );
  }

  // If not authenticated, show login view
  if (!isAuthenticated) {
    return (
      <>
        <ClickGlowEffect />
        <LoginView onLoginSuccess={handleLoginSuccess} companySettings={companySettings} />
      </>
    );
  }

  return (
    <ErrorBoundary>
      {/* Global Interactive Click Lighting Aura */}
      <ClickGlowEffect />

      <div className="flex h-screen bg-gray-50 dark:bg-slate-950 text-gray-900 dark:text-gray-100 font-sans overflow-hidden">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-gray-800 animate-in fade-in slide-in-from-bottom-5">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <p className="text-sm font-medium">{toastMessage}</p>
          </div>
        )}

        {/* Sidebar */}
        <Sidebar
          currentSection={currentSection}
          onNavigate={handleNavigate}
          isOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onQuickAction={() => setIsQuickActionOpen(true)}
          companySettings={companySettings}
          onLogout={handleLogout}
          adminUsername={adminUsername}
        />

        {/* Main Workspace Area */}
        <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
          {/* Fixed Header */}
          <Header
            currentSection={currentSection}
            onNavigate={handleNavigate}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
            onOpenNotifications={() => setIsNotificationsOpen(true)}
            onQuickAction={() => setIsQuickActionOpen(true)}
            unreadCount={unreadAlertsCount}
            currency={currency}
            onCurrencyChange={setCurrency}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onLogout={handleLogout}
            adminUsername={adminUsername}
          />

          {/* Scrollable Body Content Switcher with Code-Splitting Suspense */}
          <main className="flex-1 min-h-0 overflow-y-auto pb-16">
            <Suspense fallback={<PageLoader />}>
              {currentSection === 'dashboard' && (
                <DashboardView
                  customers={customers}
                  orders={orders}
                  payments={payments}
                  subscriptions={subscriptions}
                  serviceAccounts={serviceAccounts}
                  currency={currency}
                  onNavigate={handleNavigate}
                  onSelectCustomer={(c) => {
                    setSelectedCustomer(c);
                    handleOpenCustomerModal(c);
                  }}
                />
              )}

              {currentSection === 'customers' && (
                <CustomersView
                  customers={customers}
                  currency={currency}
                  onNavigate={(section, custId) => {
                    if (section === 'customer-profile' && custId) {
                      const cust = customers.find(c => c.id === custId);
                      if (cust) {
                        setSelectedCustomer(cust);
                        handleOpenCustomerModal(cust);
                      }
                    } else {
                      handleNavigate(section, custId);
                    }
                  }}
                  onSelectCustomer={(c) => {
                    setSelectedCustomer(c);
                    handleOpenCustomerModal(c);
                  }}
                  onCreateCustomerClick={() => {
                    setSelectedCustomer(null);
                    setCurrentSection('create-customer');
                  }}
                  onBulkDeleteCustomers={handleBulkDeleteCustomers}
                />
              )}

              {currentSection === 'create-customer' && (
                <CreateCustomerView
                  customerToEdit={selectedCustomer}
                  onSave={(cust) => {
                    if (selectedCustomer) {
                      handleUpdateCustomer(cust);
                    } else {
                      handleSaveNewCustomer(cust);
                    }
                  }}
                  onCancel={() => {
                    if (selectedCustomer) setCurrentSection('customer-profile');
                    else setCurrentSection('customers');
                  }}
                />
              )}

              {currentSection === 'customer-profile' && selectedCustomer && (
                <CustomerProfileView
                  customer={selectedCustomer}
                  onEditProfile={() => setCurrentSection('create-customer')}
                  onDeleteProfile={handleDeleteCustomer}
                  onNewSale={(customerId) => handleNavigate('invoices', customerId)}
                  onSendReminder={handleSendReminder}
                  subscriptions={subscriptions.filter((s) => s.customerId === selectedCustomer.id || (s as any).customer_id === selectedCustomer.id)}
                  purchases={[]} 
                  activities={[]} 
                  currency={currency}
                  orders={orders.filter(o => o.customerId === selectedCustomer.id || (o as any).customer_id === selectedCustomer.id)}
                  serviceAccounts={serviceAccounts.filter(s => s.assignedCustomers?.some(c => (typeof c === 'string' ? c === selectedCustomer.name : (c.id === selectedCustomer.id || c.name === selectedCustomer.name))))}
                  onRefresh={fetchAllData}
                  initialProductId={selectedProductId}
                  onClearInitialProduct={() => setSelectedProductId(undefined)}
                />
              )}

              {currentSection === 'subscriptions' && (
                <SubscriptionsView
                  subscriptions={subscriptions}
                  customers={customers}
                  currency={currency}
                  onRefresh={fetchAllData}
                  onOpenCustomerProfile={handleOpenCustomerModal}
                  onCreateInvoice={() => setCurrentSection('invoices')}
                />
              )}

              {currentSection === 'whatsapp' && (
                <WhatsAppView
                  customers={customers}
                  subscriptions={subscriptions}
                  currency={currency}
                  companySettings={companySettings}
                />
              )}

              {currentSection === 'inventory' && (
                <InventoryView
                  accounts={serviceAccounts}
                  customers={customers}
                  onAddAccount={handleAddServiceAccount}
                  onUpdateAccount={handleUpdateServiceAccount}
                  onRefresh={fetchAllData}
                  onNavigate={handleNavigate}
                />
              )}
              {currentSection === 'products' && (
                <ProductCatalogView onProductsChange={fetchAllData} />
              )}

              {currentSection === 'invoices' && (
                <InvoicesView customers={customers} currency={currency} />
              )}

              {currentSection === 'reports' && (
                <ReportsView currency={currency} />
              )}

              {currentSection === 'analytics' && (
                <AnalyticsView currency={currency} />
              )}

              {currentSection === 'calendar' && (
                <CalendarView customers={customers} />
              )}
              {currentSection === 'backup' && (
                <BackupView />
              )}

              {currentSection === 'settings' && (
                <SettingsView
                  darkMode={darkMode}
                  onToggleDarkMode={() => setDarkMode(!darkMode)}
                  currency={currency}
                  onChangeCurrency={setCurrency}
                  onOpenInvoiceSettings={() => setCurrentSection('invoice-settings')}
                  onSettingsUpdated={fetchCompanySettings}
                />
              )}

              {currentSection === 'invoice-settings' && (
                <InvoiceSettingsView
                  onBack={() => setCurrentSection('settings')}
                />
              )}

              {currentSection === 'admin-profile' && (
                <AdminProfileView
                  adminUsername={adminUsername}
                  onLogout={handleLogout}
                  onUpdateAdminName={(newName) => setAdminUsername(newName)}
                />
              )}
            </Suspense>
          </main>
        </div>
      </div>

      {/* Notification Side Drawer */}
      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        customers={customers}
        subscriptions={subscriptions}
        orders={orders}
        serviceAccounts={serviceAccounts}
        payments={payments}
        currency={currency}
        onNavigate={handleNavigate}
        onRefresh={fetchAllData}
      />

      {/* Quick Action Modal */}
      <QuickActionModal
        isOpen={isQuickActionOpen}
        onClose={() => setIsQuickActionOpen(false)}
        onNavigate={handleNavigate}
        onCreateCustomer={() => {
          setSelectedCustomer(null);
          setCurrentSection('create-customer');
        }}
      />

      {/* Add Payment Modal */}
      {selectedCustomer && (
        <AddPaymentModal
          isOpen={isAddPaymentModalOpen}
          onClose={() => setIsAddPaymentModalOpen(false)}
          customer={selectedCustomer}
          currency={currency}
          onPaymentAdded={fetchAllData}
        />
      )}
    </ErrorBoundary>
  );
}
export default App;
