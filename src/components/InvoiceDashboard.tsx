'use client'
import { useState, useCallback, useEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import {
  FiFileText, FiUsers, FiPlus, FiEdit, FiTrash2, FiEye,
  FiMenu, FiX, FiCalendar, FiCheck, FiChevronDown,
  FiDownload, FiPrinter, FiDollarSign, FiSearch,
  FiTrendingUp, FiSettings,

} from 'react-icons/fi'
import { useMediaQuery } from 'react-responsive'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'

// Define localStorage keys
const STORAGE_KEYS = {
  INVOICES: 'invoices',
  CUSTOMERS: 'customers',
  REPORTS: 'reports',
  SETTINGS: 'invoice-settings'
};

// Currency options
const CURRENCY_OPTIONS = [
  { symbol: '₹', name: 'Indian Rupee', code: 'INR' },
  { symbol: '$', name: 'US Dollar', code: 'USD' },
  { symbol: '€', name: 'Euro', code: 'EUR' },
  { symbol: '£', name: 'British Pound', code: 'GBP' },
  { symbol: '¥', name: 'Japanese Yen', code: 'JPY' },
  { symbol: '₽', name: 'Russian Ruble', code: 'RUB' },
  { symbol: '₩', name: 'South Korean Won', code: 'KRW' },
  { symbol: '₱', name: 'Philippine Peso', code: 'PHP' },
  { symbol: '฿', name: 'Thai Baht', code: 'THB' },
  { symbol: '₫', name: 'Vietnamese Dong', code: 'VND' },
];

type DocumentType =
  | 'Invoice'
  | 'Tax Invoice'
  | 'Proforma Invoice'
  | 'Receipt'
  | 'Sales Receipt'
  | 'Cash Receipt'
  | 'Quote'
  | 'Estimate'
  | 'Credit Memo'
  | 'Credit Note'
  | 'Purchase Order'
  | 'Delivery Note';

type FormComponent = React.ComponentType<{
  level: 'basic' | 'advanced';
  initialData?: any;
  onSave: (data: any) => void;
  onCancel: () => void;
  paymentStatus?: 'paid' | 'unpaid' | 'partially_paid';
  setPaymentStatus?: (status: 'paid' | 'unpaid' | 'partially_paid') => void;
  onSignatureUpload?: (file: File) => void;
  signature?: string;
  onLogoUpload?: (file: File) => void;
  logo?: string;
  currencySymbol: string;
  termsLabel: string;
}>;

// Loading component for dynamic imports
const FormSkeleton = () => (
  <div className="animate-pulse space-y-4 p-4">
    <div className="h-10 bg-gray-200 dark:bg-gray-700 w-3/4 rounded"></div>
    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
      ))}
    </div>
    <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded mt-6"></div>
  </div>
);

// Dynamic imports with better error handling
const createFormComponent = (component: () => Promise<any>) =>
  dynamic(() => component().catch(() => ({ default: () => <div>Form not available</div> })), {
    loading: () => <FormSkeleton />,
    ssr: false
  });

const formComponents: Record<DocumentType, FormComponent> = {
  'Invoice': dynamic(() => import('@/components/forms/InvoiceForm').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Tax Invoice': dynamic(() => import('@/components/forms/TaxInvoiceForm').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Proforma Invoice': dynamic(() => import('@/components/forms/ProformaInvoice').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Receipt': dynamic(() => import('@/components/forms/Receipt').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Sales Receipt': dynamic(() => import('@/components/forms/SalesReceipt').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Cash Receipt': dynamic(() => import('@/components/forms/CashReceipt').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Quote': dynamic(() => import('@/components/forms/Quote').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Estimate': dynamic(() => import('@/components/forms/Estimate').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Credit Memo': dynamic(() => import('@/components/forms/CreditMemo').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Credit Note': dynamic(() => import('@/components/forms/CreditNote').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Purchase Order': dynamic(() => import('@/components/forms/PurchaseOrder').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),

  'Delivery Note': dynamic(() => import('@/components/forms/DeliveryNote').then(comp => {
    return (props: any) => <comp.default {...props} />;
  }), { loading: () => <FormSkeleton /> }),
};

type FormLevel = 'basic' | 'advanced';
type ActiveSection = 'invoices' | 'customers' | 'reports' | 'form';

const DOCUMENT_TYPES: DocumentType[] = Object.keys(formComponents) as DocumentType[];

type InvoiceStatus = 'draft' | 'unpaid' | 'paid' | 'overdue' | 'partially_paid';

interface InvoiceItem {
  qty: number;
  description: string;
  unitPrice: number;
  amount: number;
  tax: number;
}

interface InvoiceFormData {
  from?: string;
  billTo?: string;
  shipTo?: string;
  items?: InvoiceItem[];
  invoiceNumber?: string;
  receiptNumber?: string;
  poNumber?: string;
  shippingMethod?: string;
  trackingNumber?: string;
  paymentMethod?: string;
  description?: string;
  amount?: number;
  currency?: string;
  termsLabel?: string;
  termsText?: string;
  [key: string]: any;
}

interface Invoice {
  id: string;
  type: DocumentType;
  number: string;
  date: string;
  dueDate?: string;
  validUntil?: string;
  customer: string;
  email: string;
  total: number;
  status: InvoiceStatus;
  paymentStatus: 'paid' | 'unpaid' | 'partially_paid';
  subtotal?: number;
  tax?: number;
  discount?: number;
  shipping?: number;
  signature?: string;
  logo?: string;
  notes?: string;
  terms?: string;
  formLevel: FormLevel;
  currencySymbol: string;
  termsLabel: string;
  formData: InvoiceFormData;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  documents: number;
  payments: number;
  paidAmount: number;
  totalAmount: number;
}

interface Report {
  id: string;
  customer: string;
  document: DocumentType;
  number: string;
  date: string;
  subtotal: number;
  tax: number;
  paidAmount: number;
  total: number;
  status: InvoiceStatus;
  currencySymbol: string;
}

interface Settings {
  currencySymbol: string;
  termsLabel: string;
}

// Utility functions
const generateId = () => `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const formatCurrency = (amount: number, currencySymbol: string = '₹') => {
  return `${currencySymbol}${amount.toFixed(2)}`;
};

const formatDate = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  } catch {
    return dateString;
  }
};

const calculateInvoiceStatus = (
  dueDate: string | undefined,
  paymentStatus: "paid" | "unpaid" | "partially_paid"
): InvoiceStatus => {
  if (paymentStatus === "paid") return "paid";
  if (paymentStatus === "partially_paid") return "partially_paid";

  if (dueDate) {
    const today = new Date().toISOString().split("T")[0];
    return new Date(dueDate) < new Date(today) ? "overdue" : "unpaid";
  }
  return "unpaid";
};

// Image upload utility
const handleImageUpload = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please upload an image file'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      reject(new Error('Image size should be less than 5MB'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
};

// Settings Modal Component
function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSave
}: {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onSave: (settings: Settings) => void;
}) {
  const [localSettings, setLocalSettings] = useState<Settings>(settings);

  useEffect(() => {
    if (isOpen) {
      setLocalSettings(settings);
    }
  }, [isOpen, settings]);

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full shadow-2xl">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white">
            Application Settings
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Currency Symbol
            </label>
            <select
              value={localSettings.currencySymbol}
              onChange={(e) => setLocalSettings({ ...localSettings, currencySymbol: e.target.value })}
              className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
            >
              {CURRENCY_OPTIONS.map(currency => (
                <option key={currency.code} value={currency.symbol}>
                  {currency.symbol} - {currency.name} ({currency.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Terms & Conditions Label
            </label>
            <input
              type="text"
              value={localSettings.termsLabel}
              onChange={(e) => setLocalSettings({ ...localSettings, termsLabel: e.target.value })}
              className="w-full p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-transparent dark:bg-gray-700 dark:text-white transition-colors"
              placeholder="Enter custom label for terms"
            />
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg font-medium text-gray-800 dark:text-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-lg shadow transition-all"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}



// Section Tabs Component
function SectionTabs({
  activeSection,
  handleSectionChange,
  selectedType,
}: {
  activeSection: ActiveSection;
  handleSectionChange: (section: ActiveSection) => void;
  selectedType: DocumentType | null;
}) {
  const mainSections: ActiveSection[] = ['invoices', 'customers', 'reports'];
  const isMobile = useMediaQuery({ maxWidth: 640 });

  return (
    <div className="mb-4 sm:mb-6 bg-white dark:bg-gray-800 p-3 sm:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-x-auto">
      <div className="flex flex-nowrap gap-2 min-w-max">
        {mainSections.map((section) => (
          <button
            key={section}
            onClick={() => handleSectionChange(section)}
            className={`relative px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl font-medium transition-all duration-300 whitespace-nowrap
              ${activeSection === section
                ? "bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white shadow-md"
                : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
              }`}
          >
            {section === 'invoices' ? 'Documents' : section.charAt(0).toUpperCase() + section.slice(1)}
          </button>
        ))}

        {activeSection === 'form' && selectedType && (
          <div className="flex items-center bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-2 rounded-lg gap-2 shadow-md whitespace-nowrap">
            <span className="text-sm">
              {isMobile ? selectedType.substring(0, 12) + (selectedType.length > 12 ? '...' : '') : selectedType}
            </span>
            <button
              onClick={() => handleSectionChange('invoices')}
              className="p-1 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
            >
              <FiX className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Top Navigation Component
function TopNavigation({
  onDocumentClick,
  selectedType,
  onClearData,
  onOpenSettings,
}: {
  onDocumentClick: (type: DocumentType) => void;
  selectedType: DocumentType | null;
  onClearData: () => void;
  onOpenSettings: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const isMobile = useMediaQuery({ maxWidth: 768 });

  const handleClearData = () => {
    if (confirm("Are you sure you want to clear all data? This action cannot be undone.")) {
      onClearData();
      setShowSettings(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Invoice Dashboard
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Create and manage your business documents
          </p>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            aria-label="Settings"
          >
            <FiSettings className="text-indigo-500" />
          </button>

          {showSettings && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 z-10 overflow-hidden">
              <button
                onClick={onOpenSettings}
                className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
              >
                <FiSettings className="w-4 h-4" />
                Settings
              </button>
              <button
                onClick={handleClearData}
                className="w-full px-4 py-3 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center gap-2"
              >
                <FiTrash2 className="w-4 h-4" />
                Clear All Data
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onDocumentClick('Invoice')}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-all shadow-lg hover:shadow-xl text-sm font-medium whitespace-nowrap"
              aria-label="Create new document"
            >
              <FiPlus className="text-sm" />
              <span>New Document</span>
            </button>
          </div>

          {isMobile && (
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm transition-colors"
            >
              {showMenu ? <FiX className="text-indigo-500" /> : <FiMenu className="text-indigo-500" />}
            </button>
          )}
        </div>

        {(showMenu || !isMobile) && (
          <div className="mt-3 flex flex-wrap gap-2 overflow-x-auto py-2 custom-scrollbar">
            {DOCUMENT_TYPES.map((type) => (
              <button
                key={type}
                onClick={() => onDocumentClick(type)}
                className={`px-3 py-1.5 rounded-xl transition-all duration-300 text-xs whitespace-nowrap flex items-center gap-1 ${selectedType === type
                  ? 'bg-gradient-to-r from-indigo-500/10 to-purple-600/10 text-indigo-600 dark:text-indigo-300 font-medium border border-indigo-300/30 dark:border-indigo-500/30'
                  : 'text-gray-600 hover:bg-gray-100/50 dark:text-gray-300 dark:hover:bg-gray-700/50 border border-gray-200 dark:border-gray-700'
                  }`}
              >
                <span>{isMobile && type.length > 12 ? type.substring(0, 10) + '...' : type}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Form View Component
function FormView({
  selectedType,
  formLevel,
  setFormLevel,
  FormComponent,
  initialData,
  onSave,
  onCancel,
  currencySymbol,
  termsLabel
}: {
  selectedType: DocumentType;
  formLevel: FormLevel;
  setFormLevel: (level: FormLevel) => void;
  FormComponent: FormComponent | undefined;
  initialData?: any;
  onSave: (data: any) => void;
  onCancel: () => void;
  currencySymbol: string;
  termsLabel: string;
}) {
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'unpaid' | 'partially_paid'>(
    initialData?.paymentStatus || 'unpaid'
  );
  const [signature, setSignature] = useState(initialData?.signature || '');
  const [logo, setLogo] = useState(initialData?.logo || '');
  const [isEditing] = useState(!!initialData);
  const isMobile = useMediaQuery({ maxWidth: 768 });

  useEffect(() => {
    if (initialData && initialData.formLevel) {
      setFormLevel(initialData.formLevel);
    }
  }, [initialData, setFormLevel]);

  const handleSignatureUpload = async (file: File) => {
    try {
      const imageData = await handleImageUpload(file);
      setSignature(imageData);
    } catch (error) {
      console.error('Error uploading signature:', error);
      throw error;
    }
  };

  const handleLogoUpload = async (file: File) => {
    try {
      const imageData = await handleImageUpload(file);
      setLogo(imageData);
    } catch (error) {
      console.error('Error uploading logo:', error);
      throw error;
    }
  };

  const handleSignatureRemove = () => {
    setSignature('');
  };

  const handleLogoRemove = () => {
    setLogo('');
  };

  const handleSave = (formData: any) => {
    onSave({
      ...formData,
      signature,
      logo,
      paymentStatus: isCashReceipt ? 'paid' : paymentStatus,
      formLevel
    });
  };

  const isCashReceipt = selectedType === 'Cash Receipt';
  const safeInitialData = useMemo(() => ({
    items: [],
    formLevel,
    ...(initialData || {}),
    signature,
    logo
  }), [initialData, signature, logo, formLevel]);

  return (
    <div className="w-full">
      <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-4 md:p-6 border border-gray-100 dark:border-gray-700">
        {!isCashReceipt && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
              Form Type
            </h3>
            <div className="flex bg-white dark:bg-gray-700 rounded-xl overflow-hidden shadow-sm border border-gray-200 dark:border-gray-600 w-full sm:w-auto">
              <button
                className={`flex-1 px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2 transition-all duration-300 ${formLevel === 'basic'
                  ? 'bg-gradient-to-r from-indigo-50/50 to-blue-50/50 dark:from-indigo-900/30 dark:to-blue-900/30 border-b-2 border-indigo-500'
                  : 'hover:bg-gray-50/50 dark:hover:bg-gray-600/50'
                  }`}
                onClick={() => setFormLevel('basic')}
              >
                <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center ${formLevel === 'basic'
                  ? 'border-indigo-500 bg-indigo-500'
                  : 'border-gray-300 dark:border-gray-500'
                  }`}>
                  {formLevel === 'basic' && <FiCheck className="text-white text-xs" />}
                </div>
                <div className="text-left">
                  <span className={`font-medium text-xs sm:text-sm ${formLevel === 'basic' ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300'}`}>
                    Basic Form
                  </span>
                  {!isMobile && (
                    <p className="text-xs text-gray-500 mt-0.5">Simple & Quick</p>
                  )}
                </div>
              </button>
              <button
                className={`flex-1 px-4 py-2 sm:px-5 sm:py-2.5 flex items-center gap-2 transition-all duration-300 ${formLevel === 'advanced'
                  ? 'bg-gradient-to-r from-indigo-50/50 to-blue-50/50 dark:from-indigo-900/30 dark:to-blue-900/30 border-b-2 border-indigo-500'
                  : 'hover:bg-gray-50/50 dark:hover:bg-gray-600/50'
                  }`}
                onClick={() => setFormLevel('advanced')}
              >
                <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center ${formLevel === 'advanced'
                  ? 'border-indigo-500 bg-indigo-500'
                  : 'border-gray-300 dark:border-gray-500'
                  }`}>
                  {formLevel === 'advanced' && <FiCheck className="text-white text-xs" />}
                </div>
                <div className="text-left">
                  <span className={`font-medium text-xs sm:text-sm ${formLevel === 'advanced' ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300'}`}>
                    Advanced Form
                  </span>
                  {!isMobile && (
                    <p className="text-xs text-gray-500 mt-0.5">More Details</p>
                  )}
                </div>
              </button>
            </div>
          </div>
        )}



        <div className="relative bg-gradient-to-br from-indigo-50/60 to-purple-50/60 dark:from-gray-900/70 dark:to-gray-800/80 rounded-xl p-4 md:p-6 mb-2 border border-indigo-100/50 dark:border-gray-700 backdrop-blur-sm">
          {!isCashReceipt && (
            <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs px-3 py-1 rounded-full shadow-md">
              {formLevel === 'basic' ? 'Quick Form' : 'Detailed Form'}
            </div>
          )}

          <div className="mt-2">
            {FormComponent ? (
              <FormComponent
                level={isCashReceipt ? 'basic' : formLevel}
                initialData={safeInitialData}
                onSave={handleSave}
                onCancel={onCancel}
                paymentStatus={paymentStatus}
                setPaymentStatus={isCashReceipt ? undefined : setPaymentStatus}
                onSignatureUpload={handleSignatureUpload}
                signature={signature}
                onLogoUpload={handleLogoUpload}
                logo={logo}
                currencySymbol={currencySymbol}
                termsLabel={termsLabel}
              />
            ) : (
              <FormSkeleton />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Empty State Component
function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-6 flex flex-col items-center justify-center text-center min-h-[300px] bg-gradient-to-br from-indigo-50/30 to-purple-50/30 dark:from-gray-900 dark:to-gray-800 rounded-xl">
      <div className="relative inline-block mb-4">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-500 rounded-full blur-md opacity-30 animate-pulse"></div>
        <div className="relative bg-white dark:bg-gray-800 p-4 rounded-full shadow-lg">
          <FiFileText className="text-indigo-500 text-3xl" />
        </div>
      </div>
      <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-gray-500 dark:text-gray-400 text-sm max-w-md">
        {description}
      </p>
    </div>
  );
}

// Invoice Row Component
function InvoiceRow({
  invoice,
  onView,
  onEdit,
  onDelete
}: {
  invoice: Invoice;
  onView: (invoice: Invoice) => void;
  onEdit: (invoice: Invoice) => void;
  onDelete: (id: string) => void;
}) {
  const statusColors = {
    draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    unpaid: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    paid: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    overdue: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    partially_paid: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
  };

  const isMobile = useMediaQuery({ maxWidth: 768 });

  if (isMobile) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-3 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
              <FiFileText className="text-indigo-500" />
            </div>
            <div>
              <div className="font-medium text-gray-900 dark:text-white">{invoice.number}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{formatDate(invoice.date)}</div>
            </div>
          </div>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[invoice.status]}`}>
            {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1).replace('_', ' ')}
          </span>
        </div>

        <div className="text-sm text-gray-700 dark:text-gray-300 mb-3">
          <div className="line-clamp-1">{invoice.customer}</div>
          <div className="text-xs text-gray-500">{invoice.type}</div>
        </div>

        <div className="flex justify-between items-center">
          <div className="font-mono text-sm font-medium">
            {formatCurrency(invoice.total, invoice.currencySymbol)}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => onView(invoice)}
              className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors"
              title="View invoice"
            >
              <FiEye className="w-4 h-4" />
            </button>
            <button
              onClick={() => onEdit(invoice)}
              className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-800 text-blue-600 dark:text-blue-400 transition-colors"
              title="Edit invoice"
            >
              <FiEdit className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(invoice.id)}
              className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-800 text-red-600 dark:text-red-400 transition-colors"
              title="Delete invoice"
            >
              <FiTrash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <tr className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
      <td className="p-3 font-medium text-gray-700 dark:text-gray-300">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
            <FiFileText className="text-indigo-500" />
          </div>
          <span>{invoice.type}</span>
        </div>
      </td>
      <td className="p-3">
        <div className="text-sm font-medium text-gray-900 dark:text-white">{invoice.number}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400">{formatDate(invoice.date)}</div>
      </td>
      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">
        <div className="line-clamp-1">{invoice.customer}</div>
      </td>
      <td className="p-3 text-right font-monospace text-sm font-medium">
        {formatCurrency(invoice.total, invoice.currencySymbol)}
      </td>
      <td className="p-3">
        <div className="flex justify-center">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[invoice.status]}`}>
            {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1).replace('_', ' ')}
          </span>
        </div>
      </td>
      <td className="p-3">
        <div className="flex justify-center space-x-2">
          <button
            onClick={() => onView(invoice)}
            className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors"
            title="View invoice"
          >
            <FiEye className="w-4 h-4" />
          </button>
          <button
            onClick={() => onEdit(invoice)}
            className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-800 text-blue-600 dark:text-blue-400 transition-colors"
            title="Edit invoice"
          >
            <FiEdit className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(invoice.id)}
            className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-800 text-red-600 dark:text-red-400 transition-colors"
            title="Delete invoice"
          >
            <FiTrash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// Invoices Section Component
function InvoicesSection({
  invoices,
  onView,
  onEdit,
  onDelete,
  currencySymbol
}: {
  invoices: Invoice[];
  onView: (invoice: Invoice) => void;
  onEdit: (invoice: Invoice) => void;
  onDelete: (id: string) => void;
  currencySymbol: string;
}) {
  const invoiceFilters = [
    { id: 'all', label: 'All Documents', icon: <FiFileText />, shortLabel: 'All' },
    { id: 'overdue', label: 'Overdue', icon: <FiFileText className="text-red-500" />, shortLabel: 'Overdue' },
    { id: 'partially_paid', label: 'Partially Paid', icon: <FiFileText className="text-blue-500" />, shortLabel: 'Partial' },
    { id: 'unpaid', label: 'Unpaid', icon: <FiFileText className="text-yellow-500" />, shortLabel: 'Unpaid' },
    { id: 'paid', label: 'Paid', icon: <FiFileText className="text-green-500" />, shortLabel: 'Paid' }
  ];
  const [invoiceFilter, setInvoiceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const isMobile = useMediaQuery({ maxWidth: 768 });

  const filteredInvoices = useMemo(() => {
    let result = invoices;

    if (invoiceFilter !== 'all') {
      result = result.filter(invoice => invoice.status === invoiceFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(invoice =>
        invoice.number.toLowerCase().includes(query) ||
        invoice.customer.toLowerCase().includes(query) ||
        invoice.email.toLowerCase().includes(query) ||
        invoice.type.toLowerCase().includes(query)
      );
    }

    return result;
  }, [invoices, invoiceFilter, searchQuery]);

  const financialSummary = useMemo(() => {
    const summary = {
      total: 0,
      paid: 0,
      unpaid: 0,
      overdue: 0,
      partiallyPaid: 0
    };

    invoices.forEach(invoice => {
      summary.total += invoice.total;

      switch (invoice.status) {
        case 'paid':
          summary.paid += invoice.total;
          break;
        case 'unpaid':
          summary.unpaid += invoice.total;
          break;
        case 'overdue':
          summary.overdue += invoice.total;
          break;
        case 'partially_paid':
          summary.partiallyPaid += invoice.total;
          break;
        default:
          break;
      }
    });

    return summary;
  }, [invoices]);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm overflow-hidden border border-gray-100 dark:border-gray-800">
      <div className="p-4 md:p-6 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/20 to-purple-50/20 dark:from-gray-800 dark:to-gray-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div className="flex flex-wrap gap-2">
            {invoiceFilters.map(filter => (
              <button
                key={filter.id}
                onClick={() => setInvoiceFilter(filter.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all shadow-sm ${invoiceFilter === filter.id
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium shadow-md'
                  : 'bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
              >
                {filter.icon}
                <span>{isMobile ? filter.shortLabel : filter.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-6">
          <div className="flex flex-col p-3 bg-green-50 dark:bg-green-900/20 rounded-lg shadow-sm">
            <span className="text-xs text-green-700 dark:text-green-400 mb-1">Paid</span>
            <span className="font-bold text-sm md:text-lg text-green-700 dark:text-green-400">
              {formatCurrency(financialSummary.paid, currencySymbol)}
            </span>
          </div>
          <div className="flex flex-col p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg shadow-sm">
            <span className="text-xs text-yellow-700 dark:text-yellow-400 mb-1">Unpaid</span>
            <span className="font-bold text-sm md:text-lg text-yellow-700 dark:text-yellow-400">
              {formatCurrency(financialSummary.unpaid, currencySymbol)}
            </span>
          </div>
          <div className="flex flex-col p-3 bg-red-50 dark:bg-red-900/20 rounded-lg shadow-sm">
            <span className="text-xs text-red-700 dark:text-red-400 mb-1">Overdue</span>
            <span className="font-bold text-sm md:text-lg text-red-700 dark:text-red-400">
              {formatCurrency(financialSummary.overdue, currencySymbol)}
            </span>
          </div>
          <div className="flex flex-col p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg shadow-sm">
            <span className="text-xs text-blue-700 dark:text-blue-400 mb-1">Partial Paid</span>
            <span className="font-bold text-sm md:text-lg text-blue-700 dark:text-blue-400">
              {formatCurrency(financialSummary.partiallyPaid, currencySymbol)}
            </span>
          </div>
          <div className="flex flex-col p-3 bg-white dark:bg-gray-700 rounded-lg shadow-sm">
            <span className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total</span>
            <span className="font-bold text-sm md:text-lg dark:text-white">
              {formatCurrency(financialSummary.total, currencySymbol)}
            </span>
          </div>
        </div>
      </div>

      {filteredInvoices.length > 0 ? (
        <>
          {isMobile ? (
            <div className="p-4">
              {filteredInvoices.map(invoice => (
                <InvoiceRow
                  key={invoice.id}
                  invoice={invoice}
                  onView={onView}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800 text-left">
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Type</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Number / Date</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Customer</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Amount</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-center">Status</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map(invoice => (
                    <InvoiceRow
                      key={invoice.id}
                      invoice={invoice}
                      onView={onView}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No documents found"
          description={searchQuery || invoiceFilter !== 'all'
            ? "Try adjusting your search or filter criteria"
            : "Get started by creating a new document"}
        />
      )}
    </div>
  );
}

// Customer Row Component
function CustomerRow({
  customer,
  invoices
}: {
  customer: Customer;
  invoices: Invoice[];
}) {
  const customerInvoices = useMemo(() =>
    invoices.filter(inv => inv.customer === customer.name),
    [invoices, customer.name]
  );

  const documents = customerInvoices.length;
  const payments = customerInvoices.filter(inv =>
    inv.status === 'paid' || inv.status === 'partially_paid'
  ).length;

  const paidAmount = customerInvoices.reduce((sum, inv) => {
    if (inv.status === 'paid') return sum + inv.total;
    if (inv.status === 'partially_paid') return sum + (inv.total * 0.5);
    return sum;
  }, 0);

  const total = customerInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const currencySymbol = customerInvoices.length > 0 ? customerInvoices[0].currencySymbol : '₹';

  const isMobile = useMediaQuery({ maxWidth: 768 });

  if (isMobile) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-3 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1">
            <div className="font-medium text-gray-900 dark:text-white">{customer.name}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="text-center">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Documents</div>
            <span className="px-2 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300 rounded-full text-xs">
              {documents}
            </span>
          </div>
          <div className="text-center">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Payments</div>
            <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-xs">
              {payments}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Paid Amount</div>
            <div className="font-monospace text-sm font-medium">{formatCurrency(paidAmount, currencySymbol)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total Amount</div>
            <div className="font-monospace text-sm font-medium">{formatCurrency(total, currencySymbol)}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <tr className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
      <td className="p-3 font-medium text-gray-700 dark:text-gray-300">
        <div className="flex items-center gap-3">
          <div>
            <div>{customer.name}</div>
          </div>
        </div>
      </td>
      <td className="p-3 text-center">
        <span className="px-2 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-300 rounded-full text-xs">
          {documents}
        </span>
      </td>
      <td className="p-3 text-center">
        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-xs">
          {payments}
        </span>
      </td>
      <td className="p-3 text-right font-monospace text-sm font-medium">
        {formatCurrency(paidAmount, currencySymbol)}
      </td>
      <td className="p-3 text-right font-monospace text-sm font-medium">
        {formatCurrency(total, currencySymbol)}
      </td>
    </tr>
  );
}

// Customers Section Component
function CustomersSection({
  customers,
  invoices
}: {
  customers: Customer[];
  invoices: Invoice[];
}) {
  const customerFilters = [
    { id: 'all', label: 'All Customers', icon: <FiUsers />, shortLabel: 'All' },
    { id: 'overdue', label: 'Overdue', icon: <FiUsers className="text-red-500" />, shortLabel: 'Overdue' },
    { id: 'unpaid', label: 'Unpaid', icon: <FiUsers className="text-yellow-500" />, shortLabel: 'Unpaid' },
    { id: 'partially_paid', label: 'Partially Paid', icon: <FiUsers className="text-blue-500" />, shortLabel: 'Partial' },
    { id: 'paid', label: 'Paid', icon: <FiUsers className="text-green-500" />, shortLabel: 'Paid' }
  ];

  const [customerFilter, setCustomerFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const isMobile = useMediaQuery({ maxWidth: 768 });

  const filteredCustomers = useMemo(() => {
    let result = customers;

    if (customerFilter !== 'all') {
      result = result.filter(customer => {
        const customerInvoices = invoices.filter(inv => inv.customer === customer.name);

        if (customerFilter === 'overdue') {
          return customerInvoices.some(inv => inv.status === 'overdue');
        } else if (customerFilter === 'unpaid') {
          return customerInvoices.some(inv => inv.status === 'unpaid');
        } else if (customerFilter === 'partially_paid') {
          return customerInvoices.some(inv => inv.status === 'partially_paid');
        } else if (customerFilter === 'paid') {
          return customerInvoices.some(inv => inv.status === 'paid');
        }

        return true;
      });
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(customer =>
        customer.name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query)
      );
    }

    return result;
  }, [customers, invoices, customerFilter, searchQuery]);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm overflow-hidden border border-gray-100 dark:border-gray-800">
      <div className="p-4 md:p-6 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/20 to-purple-50/20 dark:from-gray-800 dark:to-gray-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div className="flex flex-wrap gap-2">
            {customerFilters.map(filter => (
              <button
                key={filter.id}
                onClick={() => setCustomerFilter(filter.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all shadow-sm ${customerFilter === filter.id
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium shadow-md'
                  : 'bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
              >
                {filter.icon}
                <span>{isMobile ? filter.shortLabel : filter.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredCustomers.length > 0 ? (
        <>
          {isMobile ? (
            <div className="p-4">
              {filteredCustomers.map(customer => (
                <CustomerRow
                  key={customer.id}
                  customer={customer}
                  invoices={invoices}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800 text-left">
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Customer</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-center">Documents</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-center">Payments</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Paid Amount</th>
                    <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map(customer => (
                    <CustomerRow
                      key={customer.id}
                      customer={customer}
                      invoices={invoices}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No customers found"
          description={searchQuery || customerFilter !== 'all'
            ? "Try adjusting your search or filter criteria"
            : "Add customers by creating documents"}
        />
      )}
    </div>
  );
}

// Reports Section Component
function ReportsSection({
  reports,
  currencySymbol
}: {
  reports: Report[];
  currencySymbol: string;
}) {
  const statusOptions = [
    { id: 'all', label: 'All Status' },
    { id: 'overdue', label: 'Overdue' },
    { id: 'unpaid', label: 'Unpaid' },
    { id: 'partially_paid', label: 'Partially Paid' },
    { id: 'paid', label: 'Paid' },
    { id: 'draft', label: 'Draft' }
  ];

  const documentsOption = [
    { id: 'all', label: 'All Documents' },
    ...DOCUMENT_TYPES.map(type => ({ id: type, label: type }))
  ];

  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [statusFilter, setStatusFilter] = useState('all');
  const [documentFilter, setDocumentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const isMobile = useMediaQuery({ maxWidth: 768 });

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDateRange(prev => ({ ...prev, [name]: value }));
  };

  const handleLastMonth = () => {
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());

    setDateRange({
      from: lastMonth.toISOString().split('T')[0],
      to: today.toISOString().split('T')[0]
    });
  };

  const handleLastQuarter = () => {
    const today = new Date();
    const lastQuarter = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());

    setDateRange({
      from: lastQuarter.toISOString().split('T')[0],
      to: today.toISOString().split('T')[0]
    });
  };

  const handleExportPDF = async () => {
    setIsExportingPDF(true);

    try {
      const doc = new jsPDF('landscape', 'pt', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 40;

      // Header
      doc.setFillColor(79, 70, 229);
      doc.rect(0, 0, pageWidth, 80, 'F');
      doc.setFontSize(26);
      doc.setTextColor(255, 255, 255);
      doc.text('FINANCIAL REPORTS', pageWidth / 2, 30, { align: 'center' });

      // Summary data
      const totalAmount = filteredReports.reduce((sum, report) => sum + report.total, 0);
      const paidAmount = filteredReports.reduce((sum, report) => sum + report.paidAmount, 0);
      const outstandingAmount = totalAmount - paidAmount;

      let yPosition = 100;

      doc.setFontSize(16);
      doc.setTextColor(79, 70, 229);
      doc.text('FINANCIAL SUMMARY', margin, yPosition);
      yPosition += 25;

      // Summary table
      autoTable(doc, {
        startY: yPosition,
        head: [['Metric', 'Value', 'Percentage']],
        body: [
          ['Total Documents', filteredReports.length.toString(), '100%'],
          ['Total Amount', `${currencySymbol}${totalAmount.toFixed(2)}`, '100%'],
          ['Paid Amount', `${currencySymbol}${paidAmount.toFixed(2)}`, `${((paidAmount / totalAmount) * 100).toFixed(1)}%`],
          ['Outstanding Amount', `${currencySymbol}${outstandingAmount.toFixed(2)}`, `${((outstandingAmount / totalAmount) * 100).toFixed(1)}%`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold', fontSize: 12 },
        bodyStyles: { fontSize: 11, cellPadding: 8 },
        styles: { lineColor: [79, 70, 229], lineWidth: 0.1 },
        margin: { top: 5 }
      });

      // Status breakdown
      const statusCounts = filteredReports.reduce((acc, report) => {
        acc[report.status] = (acc[report.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const statusData = Object.entries(statusCounts).map(([status, count]) => [
        status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '),
        count.toString(),
        `${((count / filteredReports.length) * 100).toFixed(1)}%`
      ]);

      const finalY = (doc as any).lastAutoTable.finalY + 20;
      doc.setFontSize(16);
      doc.setTextColor(79, 70, 229);
      doc.text('STATUS BREAKDOWN', margin, finalY);

      autoTable(doc, {
        startY: finalY + 10,
        head: [['Status', 'Count', 'Percentage']],
        body: statusData,
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold', fontSize: 12 },
        bodyStyles: { fontSize: 11, cellPadding: 8 },
        styles: { lineColor: [79, 70, 229], lineWidth: 0.2 },
        margin: { top: 10 }
      });

      // Detailed report
      const detailedFinalY = (doc as any).lastAutoTable.finalY + 20;
      doc.setFontSize(14);
      doc.setTextColor(79, 70, 229);
      doc.text('DETAILED REPORT', margin, detailedFinalY);

      const detailedData = filteredReports.map(report => [
        report.customer,
        report.document,
        report.number,
        report.date,
        `${currencySymbol}${(report.subtotal || 0).toFixed(2)}`,
        `${currencySymbol}${(report.tax || 0).toFixed(2)}`,
        `${currencySymbol}${(report.paidAmount || 0).toFixed(2)}`,
        `${currencySymbol}${(report.total || 0).toFixed(2)}`,
        report.status.charAt(0).toUpperCase() + report.status.slice(1).replace('_', ' ')
      ]);

      autoTable(doc, {
        startY: detailedFinalY + 20,
        head: [['Customer', 'Document', 'Number', 'Date', 'Subtotal', 'Tax', 'Paid Amount', 'Total', 'Status']],
        body: detailedData,
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold', fontSize: 10 },
        bodyStyles: { fontSize: 9, cellPadding: 4, overflow: 'linebreak', cellWidth: 'wrap' },
        styles: { lineColor: [79, 70, 229], lineWidth: 0.2 },
        margin: { top: 10 },
        pageBreak: 'auto',
        rowPageBreak: 'avoid',
        tableWidth: 'auto',
        columnStyles: {
          0: { cellWidth: 100 }, 1: { cellWidth: 100 }, 2: { cellWidth: 70 }, 3: { cellWidth: 100 },
          4: { cellWidth: 90 }, 5: { cellWidth: 70 }, 6: { cellWidth: 70 }, 7: { cellWidth: 90 }, 8: { cellWidth: 70 }
        }
      });

      // Page numbers
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, doc.internal.pageSize.getHeight() - 20, { align: 'right' });
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, margin, doc.internal.pageSize.getHeight() - 20);
      }

      const fileName = `financial_reports_${new Date().toISOString().split('T')[0]}_${Date.now()}.pdf`;
      doc.save(fileName);

    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Error exporting PDF. Please try again.');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleExportExcel = () => {
    setIsExportingExcel(true);

    try {
      const workbook = XLSX.utils.book_new();

      // Summary sheet
      const totalAmount = filteredReports.reduce((sum, report) => sum + report.total, 0);
      const paidAmount = filteredReports.reduce((sum, report) => sum + report.paidAmount, 0);
      const outstandingAmount = totalAmount - paidAmount;

      const summaryData = [
        ['Financial Reports Summary'],
        [''],
        ['Report Generated on', new Date().toLocaleDateString()],
        ['Date Range', `${dateRange.from || 'All Dates'} to ${dateRange.to || 'Present'}`],
        ['Total Documents Filtered', filteredReports.length],
        [''],
        ['Financial Summary'],
        ['Total Amount', totalAmount],
        ['Paid Amount', paidAmount],
        ['Outstanding Amount', outstandingAmount],
        [''],
        ['Status Breakdown'],
        ...Object.entries(
          filteredReports.reduce((acc, report) => {
            acc[report.status] = (acc[report.status] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        ).map(([status, count]) => [status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '), count])
      ];

      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

      // Detailed data sheet
      const data = filteredReports.map(report => ({
        'Customer': report.customer,
        'Document Type': report.document,
        'Document Number': report.number,
        'Date': report.date,
        'Subtotal': report.subtotal,
        'Tax Amount': report.tax,
        'Paid Amount': report.paidAmount,
        'Total Amount': report.total,
        'Status': report.status.charAt(0).toUpperCase() + report.status.slice(1).replace('_', ' '),
        'Days Outstanding': report.status === 'paid' ? 0 : Math.floor((new Date().getTime() - new Date(report.date).getTime()) / (1000 * 3600 * 24))
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Detailed Report');

      // Status analysis sheet
      const statusCounts = filteredReports.reduce((acc, report) => {
        acc[report.status] = (acc[report.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const chartData = [
        ['Status', 'Count', 'Percentage'],
        ...Object.entries(statusCounts).map(([status, count]) => [
          status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '),
          count,
          `${((count / filteredReports.length) * 100).toFixed(1)}%`
        ])
      ];

      const chartSheet = XLSX.utils.aoa_to_sheet(chartData);
      XLSX.utils.book_append_sheet(workbook, chartSheet, 'Status Analysis');

      const fileName = `financial_reports_${new Date().toISOString().split('T')[0]}_${Date.now()}.xlsx`;
      XLSX.writeFile(workbook, fileName);

    } catch (error) {
      console.error('Error exporting Excel:', error);
      alert('Error exporting Excel. Please try again.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const totalAmount = filteredReports.reduce((sum, report) => sum + report.total, 0);
    const paidAmount = filteredReports.reduce((sum, report) => sum + report.paidAmount, 0);
    const outstandingAmount = totalAmount - paidAmount;

    const statusCounts = filteredReports.reduce((acc, report) => {
      acc[report.status] = (acc[report.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusBreakdown = Object.entries(statusCounts)
      .map(([status, count]) =>
        `<tr>
          <td>${status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}</td>
          <td>${count}</td>
          <td>${((count / filteredReports.length) * 100).toFixed(1)}%</td>
        </tr>`
      )
      .join('');

    const reportRows = filteredReports
      .map(report => `
        <tr>
          <td>${report.customer}</td>
          <td>${report.document}</td>
          <td>${report.number}</td>
          <td>${report.date}</td>
          <td>${currencySymbol}${report.subtotal.toFixed(2)}</td>
          <td>${currencySymbol}${report.tax.toFixed(2)}</td>
          <td>${currencySymbol}${report.paidAmount.toFixed(2)}</td>
          <td>${currencySymbol}${report.total.toFixed(2)}</td>
          <td>${report.status.charAt(0).toUpperCase() + report.status.slice(1).replace('_', ' ')}</td>
        </tr>
      `)
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Financial Reports</title>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #4f46e5; padding-bottom: 10px; }
            h1 { color: #4f46e5; margin: 0; }
            .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 30px; }
            .summary-card { padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); background: #f9fafb; }
            .summary-card h3 { margin: 0; font-size: 14px; color: #6b7280; }
            .summary-card p { margin: 5px 0 0; font-size: 18px; font-weight: bold; color: #4f46e5; }
            .status-table, .report-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            .status-table th, .status-table td, .report-table th, .report-table td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; }
            .status-table th, .report-table th { background-color: #4f46e5; color: white; }
            .report-table { font-size: 12px; margin-top: 20px; }
            @media print { body { margin: 0; } .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>FINANCIAL REPORTS</h1>
            <p>Report Generated on: ${new Date().toLocaleDateString()}</p>
            <p>Date Range: ${dateRange.from || 'All Dates'} to ${dateRange.to || 'Present'}</p>
          </div>
          <div class="summary">
            <div class="summary-card"><h3>Total Documents</h3><p>${filteredReports.length}</p></div>
            <div class="summary-card"><h3>Total Amount</h3><p>${currencySymbol}${totalAmount.toFixed(2)}</p></div>
            <div class="summary-card"><h3>Paid Amount</h3><p>${currencySymbol}${paidAmount.toFixed(2)}</p></div>
            <div class="summary-card"><h3>Outstanding Amount</h3><p>${currencySymbol}${outstandingAmount.toFixed(2)}</p></div>
          </div>
          <h2>Status Breakdown</h2>
          <table class="status-table">
            <thead><tr><th>Status</th><th>Count</th><th>Percentage</th></tr></thead>
            <tbody>${statusBreakdown}</tbody>
          </table>
          <h2>Detailed Report</h2>
          <table class="report-table">
            <thead>
              <tr>
                <th>Customer</th><th>Document</th><th>Number</th><th>Date</th>
                <th>Subtotal</th><th>Tax</th><th>Paid Amount</th><th>Total</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${reportRows}</tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const filteredReports = useMemo(() => {
    let result = [...reports];

    if (dateRange.from) {
      result = result.filter(report => report.date >= dateRange.from);
    }
    if (dateRange.to) {
      result = result.filter(report => report.date <= dateRange.to);
    }

    if (statusFilter !== 'all') {
      result = result.filter(report => report.status === statusFilter);
    }

    if (documentFilter !== 'all') {
      result = result.filter(report => report.document === documentFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(report =>
        report.customer.toLowerCase().includes(query) ||
        report.number.toLowerCase().includes(query) ||
        report.document.toLowerCase().includes(query)
      );
    }

    return result;
  }, [reports, dateRange, statusFilter, documentFilter, searchQuery]);

  const summaryStats = useMemo(() => {
    const totalAmount = filteredReports.reduce((sum, report) => sum + report.total, 0);
    const paidAmount = filteredReports.reduce((sum, report) => sum + report.paidAmount, 0);
    const outstandingAmount = totalAmount - paidAmount;

    return {
      totalDocuments: filteredReports.length,
      totalAmount,
      paidAmount,
      outstandingAmount
    };
  }, [filteredReports]);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl sm:rounded-2xl shadow-lg sm:shadow-xl overflow-hidden border border-gray-100 dark:border-gray-800">
      <div className="p-3 sm:p-4 md:p-6 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-indigo-50/20 to-purple-50/20 dark:from-gray-800 dark:to-gray-800">
        <div className="mb-3 sm:mb-4 md:mb-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 w-1.5 sm:w-2 h-6 sm:h-8 rounded-full"></div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white">My Reports</h2>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5">
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 p-3 sm:p-4 rounded-xl shadow-sm border border-indigo-100 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Documents</p>
                <p className="text-lg sm:text-xl font-bold text-indigo-600 dark:text-indigo-400">{summaryStats.totalDocuments}</p>
              </div>
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                <FiFileText className="text-indigo-500 text-lg" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-gray-800 dark:to-gray-700 p-3 sm:p-4 rounded-xl shadow-sm border border-green-100 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Total Amount</p>
                <p className="text-lg sm:text-xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(summaryStats.totalAmount, currencySymbol)}
                </p>
              </div>
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <FiDollarSign className="text-green-500 text-lg" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-gray-800 dark:to-gray-700 p-3 sm:p-4 rounded-xl shadow-sm border border-blue-100 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Paid Amount</p>
                <p className="text-lg sm:text-xl font-bold text-blue-600 dark:text-blue-400">
                  {formatCurrency(summaryStats.paidAmount, currencySymbol)}
                </p>
              </div>
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <FiCheck className="text-blue-500 text-lg" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-700 p-3 sm:p-4 rounded-xl shadow-sm border border-amber-100 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Outstanding</p>
                <p className="text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400">
                  {formatCurrency(summaryStats.outstandingAmount, currencySymbol)}
                </p>
              </div>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <FiTrendingUp className="text-amber-500 text-lg" />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 sm:gap-3 mb-4 sm:mb-5">
          <button
            onClick={handleLastMonth}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-1"
          >
            <FiCalendar className="text-indigo-500" />
            <span>Last Month</span>
          </button>

          <button
            onClick={handleLastQuarter}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-1"
          >
            <FiCalendar className="text-indigo-500" />
            <span>Last Quarter</span>
          </button>

          <button
            onClick={handleExportPDF}
            disabled={isExportingPDF || isExportingExcel}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            {isExportingPDF ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-500"></div>
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <FiDownload className="text-indigo-500" />
                <span>Export to PDF</span>
              </>
            )}
          </button>

          <button
            onClick={handleExportExcel}
            disabled={isExportingExcel || isExportingPDF}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-1 disabled:opacity-50"
          >
            {isExportingExcel ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-500"></div>
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <FiDownload className="text-indigo-500" />
                <span>Export to Excel</span>
              </>
            )}
          </button>

          <button
            onClick={handlePrint}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center gap-1"
          >
            <FiPrinter className="text-indigo-500" />
            <span>Print Report</span>
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div className="w-full">
            <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Date From
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiCalendar className="text-gray-400" />
              </div>
              <input
                type="date"
                name="from"
                value={dateRange.from}
                onChange={handleDateChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 dark:text-white shadow-sm text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="w-full">
            <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Date To
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiCalendar className="text-gray-400" />
              </div>
              <input
                type="date"
                name="to"
                value={dateRange.to}
                onChange={handleDateChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 dark:text-white shadow-sm text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="w-full">
            <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full p-2 sm:p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-transparent dark:bg-gray-800 dark:text-white shadow-sm appearance-none text-xs sm:text-sm"
              >
                {statusOptions.map(option => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                <FiChevronDown />
              </div>
            </div>
          </div>

          <div className="w-full">
            <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Document Type
            </label>
            <div className="relative">
              <select
                value={documentFilter}
                onChange={(e) => setDocumentFilter(e.target.value)}
                className="w-full p-2 sm:p-2.5 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-transparent dark:bg-gray-800 dark:text-white shadow-sm appearance-none text-xs sm:text-sm"
              >
                {documentsOption.map(type => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700 dark:text-gray-300">
                <FiChevronDown />
              </div>
            </div>
          </div>

          <div className="w-full">
            <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Search
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiSearch className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search reports..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 dark:text-white shadow-sm text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {filteredReports.length > 0 ? (
        <div className="p-4 sm:p-6">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="bg-gray-100 dark:bg-gray-800 text-left">
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Customer</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Document</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Number</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">Date</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Subtotal</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Tax</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Paid Amount</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-right">Total</th>
                  <th className="p-3 text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report, index) => {
                  const statusColors = {
                    draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                    unpaid: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
                    paid: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
                    overdue: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
                    partially_paid: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                  };

                  return (
                    <tr key={`${report.id}-${index}`} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{report.customer}</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{report.document}</td>
                      <td className="p-3 text-sm text-gray-700 dark:text-gray-300">{report.number}</td>
                      <td className="p-3 text-sm text-gray-500 dark:text-gray-400">{formatDate(report.date)}</td>
                      <td className="p-3 text-right font-monospace text-sm">
                        {formatCurrency(report.subtotal || 0, report.currencySymbol)}
                      </td>
                      <td className="p-3 text-right font-monospace text-sm">
                        {formatCurrency(report.tax || 0, report.currencySymbol)}
                      </td>
                      <td className="p-3 text-right font-monospace text-sm">
                        {formatCurrency(report.paidAmount || 0, report.currencySymbol)}
                      </td>
                      <td className="p-3 text-right font-monospace text-sm font-medium">
                        {formatCurrency(report.total || 0, report.currencySymbol)}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[report.status]}`}>
                          {report.status.charAt(0).toUpperCase() + report.status.slice(1).replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No reports available"
          description={searchQuery || dateRange.from || dateRange.to || statusFilter !== 'all' || documentFilter !== 'all'
            ? "Try adjusting your search or filter criteria"
            : "Generate reports by creating documents"}
        />
      )}
    </div>
  );
}

// Invoice Preview Modal Component
function InvoicePreviewModal({
  invoice,
  onClose,
  currencySymbol,
  termsLabel
}: {
  invoice: Invoice | null;
  onClose: () => void;
  currencySymbol: string;
  termsLabel: string;
}) {
  const [signatureError, setSignatureError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const isMobile = useMediaQuery({ maxWidth: 768 });

  useEffect(() => {
    setSignatureError(false);
    setLogoError(false);
  }, [invoice]);

  const isValidImage = (str: string) => {
    if (!str) return false;
    try {
      new URL(str);
      return true;
    } catch (_) {
      return str.startsWith('data:image/');
    }
  };

  const handlePrint = (invoice: Invoice) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const formattedDate = formatDate(invoice.date);
    const formattedDueDate = invoice.dueDate ? formatDate(invoice.dueDate) : '';
    const formattedValidUntil = invoice.validUntil ? formatDate(invoice.validUntil) : '';
    const displayCurrencySymbol = invoice.currencySymbol || currencySymbol;
    const displayTermsLabel = invoice.termsLabel || termsLabel;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${invoice.type} - ${invoice.number}</title>
          <meta charset="UTF-8">
          <style>
            body {
              font-family: Arial, sans-serif;
              margin: 0;
              padding: 20px;
              color: #333;
            }
            .header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
              border-bottom: 2px solid #4f46e5;
              padding-bottom: 20px;
            }
            .company-info {
              flex: 1;
            }
            .invoice-info {
              text-align: right;
            }
            h1 {
              color: #4f46e5;
              margin: 0 0 10px 0;
            }
            .details-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 20px;
              margin-bottom: 30px;
            }
            .section {
              margin-bottom: 15px;
            }
            .section h3 {
              margin: 0 0 10px 0;
              font-size: 14px;
              color: #6b7280;
            }
            .section-content {
              background: #f9fafb;
              padding: 15px;
              border-radius: 8px;
              border: 1px solid #e5e7eb;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            th {
              background-color: #4f46e5;
              color: white;
              padding: 12px;
              text-align: left;
            }
            td {
              padding: 12px;
              border-bottom: 1px solid #e5e7eb;
            }
            .totals {
              margin-left: auto;
              width: 300px;
            }
            .totals-row {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
            }
            .total-row {
              font-weight: bold;
              border-top: 2px solid #e5e7eb;
              padding-top: 12px;
            }
            .signature {
              margin-top: 60px;
              text-align: right;
            }
            .signature-line {
              border-top: 1px solid #000;
              width: 200px;
              margin-left: auto;
              margin-bottom: 5px;
            }
            @media print {
              body {
                margin: 0;
                padding: 15px;
              }
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company-info">
              ${invoice.logo && isValidImage(invoice.logo) && !logoError ?
        `<img src="${invoice.logo}" alt="Company Logo" style="max-height: 60px; margin-bottom: 15px;">` : ''}
              <div class="section-content">
                ${invoice.formData.from?.replace(/\n/g, '<br>') || 'Not specified'}
              </div>
            </div>
            <div class="invoice-info">
              <h1>${invoice.type}</h1>
              <div><strong>Number:</strong> ${invoice.number}</div>
              <div><strong>Date:</strong> ${formattedDate}</div>
              ${formattedDueDate ? `<div><strong>Due Date:</strong> ${formattedDueDate}</div>` : ''}
              ${formattedValidUntil ? `<div><strong>Valid Until:</strong> ${formattedValidUntil}</div>` : ''}
              ${invoice.formData.poNumber ? `<div><strong>P.O. Number:</strong> ${invoice.formData.poNumber}</div>` : ''}
            </div>
          </div>

          <div class="details-grid">
            <div class="section">
              <h3>BILL TO</h3>
              <div class="section-content">
                ${invoice.formData.billTo?.replace(/\n/g, '<br>') || 'Not specified'}
              </div>
            </div>
            
            ${invoice.formData.shipTo ? `
            <div class="section">
              <h3>SHIP TO</h3>
              <div class="section-content">
                ${invoice.formData.shipTo.replace(/\n/g, '<br>')}
              </div>
            </div>
            ` : ''}
          </div>

          ${invoice.type === 'Cash Receipt' ? `
            <div class="section">
              <h3>PAYMENT DETAILS</h3>
              <div class="section-content">
                <div style="margin-bottom: 15px;">
                  <strong>Description:</strong><br>
                  ${invoice.formData.description || 'No description'}
                </div>
                <div style="margin-bottom: 15px;">
                  <strong>Amount:</strong><br>
                  ${displayCurrencySymbol}${invoice.total.toFixed(2)}
                </div>
                ${invoice.formData.paymentMethod ? `
                <div>
                  <strong>Payment Method:</strong><br>
                  ${invoice.formData.paymentMethod}
                </div>
                ` : ''}
              </div>
            </div>
          ` : `
            <table>
              <thead>
                <tr>
                  <th>Qty</th>
                  <th>Description</th>
                  <th>Unit Price</th>
                  <th>Amount</th>
                  <th>Tax</th>
                </tr>
              </thead>
              <tbody>
                ${(invoice.formData.items || []).map((item: any) => `
                  <tr>
                    <td>${item.qty || 1}</td>
                    <td>${item.description || 'No description'}</td>
                    <td>${displayCurrencySymbol}${(item.unitPrice || item.amount || 0).toFixed(2)}</td>
                    <td>${displayCurrencySymbol}${(item.amount || 0).toFixed(2)}</td>
                    <td>${displayCurrencySymbol}${(item.tax || 0).toFixed(2)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="totals">
              <div class="totals-row">
                <span>Subtotal:</span>
                <span>${displayCurrencySymbol}${(invoice.subtotal || 0).toFixed(2)}</span>
              </div>
              ${invoice.tax ? `
              <div class="totals-row">
                <span>Tax:</span>
                <span>${displayCurrencySymbol}${(invoice.tax || 0).toFixed(2)}</span>
              </div>
              ` : ''}
              ${invoice.discount ? `
              <div class="totals-row">
                <span>Discount:</span>
                <span>-${displayCurrencySymbol}${(invoice.discount || 0).toFixed(2)}</span>
              </div>
              ` : ''}
              ${invoice.shipping ? `
              <div class="totals-row">
                <span>Shipping:</span>
                <span>${displayCurrencySymbol}${(invoice.shipping || 0).toFixed(2)}</span>
              </div>
              ` : ''}
              <div class="totals-row total-row">
                <span>Total:</span>
                <span>${displayCurrencySymbol}${invoice.total.toFixed(2)}</span>
              </div>
            </div>
          `}

          ${invoice.terms ? `
            <div class="section">
              <h3>${displayTermsLabel}</h3>
              <div class="section-content">
                ${invoice.terms.replace(/\n/g, '<br>')}
              </div>
            </div>
          ` : ''}

          <div class="signature">
            ${invoice.signature && isValidImage(invoice.signature) && !signatureError ?
        `<img src="${invoice.signature}" alt="Signature" style="max-height: 60px; margin-bottom: 10px;">` :
        '<div class="signature-line"></div>'}
            <div>Authorized Signature</div>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      setTimeout(() => printWindow.close(), 100);
    }, 500);
  };

  if (!invoice) return null;

  const displayCurrencySymbol = invoice.currencySymbol || currencySymbol;
  const displayTermsLabel = invoice.termsLabel || termsLabel;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-auto shadow-2xl">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white">
            {invoice.type} Preview
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row justify-between items-start mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h1 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{invoice.type}</h1>
              </div>
              <div className="text-right mt-4 sm:mt-0">
                {invoice.logo && isValidImage(invoice.logo) && !logoError && (
                  <div className="flex justify-end mb-2">
                    <img
                      src={invoice.logo}
                      alt="Company Logo"
                      className="max-h-16"
                      onError={() => setLogoError(true)}
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 gap-1 text-sm">
                  <div><strong>{invoice.type} Number:</strong> {invoice.number}</div>
                  <div><strong>Date:</strong> {formatDate(invoice.date)}</div>
                  {invoice.type === 'Purchase Order' && invoice.formData.poNumber && (
                    <div><strong>P.O.#:</strong> {invoice.formData.poNumber}</div>
                  )}
                  {invoice.dueDate && invoice.type !== 'Cash Receipt' && (
                    <div><strong>Due Date:</strong> {formatDate(invoice.dueDate)}</div>
                  )}
                </div>
              </div>
            </div>

            {/* From, Bill To, Ship To */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">From</h3>
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                  <div className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 text-sm">
                    {invoice.formData.from || 'Not specified'}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Bill To</h3>
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                  <div className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 text-sm">
                    {invoice.formData.billTo || 'Not specified'}
                  </div>
                </div>
              </div>
              {invoice.formData.shipTo && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Ship To</h3>
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                    <div className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 text-sm">
                      {invoice.formData.shipTo}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Additional information */}
            {(invoice.type === 'Purchase Order' && invoice.formData.poNumber) ||
              (invoice.type === 'Quote' && invoice.validUntil) ||
              (invoice.type === 'Estimate' && invoice.validUntil) ||
              (invoice.type === 'Delivery Note' && (invoice.formData.shippingMethod || invoice.formData.trackingNumber)) ? (
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-6 border-l-4 border-blue-500">
                <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">Additional Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {invoice.type === 'Purchase Order' && invoice.formData.poNumber && (
                    <div>
                      <span className="text-sm text-blue-600 dark:text-blue-400">PO Number: </span>
                      <span className="text-blue-800 dark:text-blue-200">{invoice.formData.poNumber}</span>
                    </div>
                  )}
                  {(invoice.type === 'Quote' || invoice.type === 'Estimate') && invoice.validUntil && (
                    <div>
                      <span className="text-sm text-blue-600 dark:text-blue-400">Valid Until: </span>
                      <span className="text-blue-800 dark:text-blue-200">{formatDate(invoice.validUntil)}</span>
                    </div>
                  )}
                  {invoice.type === 'Delivery Note' && invoice.formData.shippingMethod && (
                    <div>
                      <span className="text-sm text-blue-600 dark:text-blue-400">Shipping Method: </span>
                      <span className="text-blue-800 dark:text-blue-200">{invoice.formData.shippingMethod}</span>
                    </div>
                  )}
                  {invoice.type === 'Delivery Note' && invoice.formData.trackingNumber && (
                    <div>
                      <span className="text-sm text-blue-600 dark:text-blue-400">Tracking Number: </span>
                      <span className="text-blue-800 dark:text-blue-200">{invoice.formData.trackingNumber}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Items table or Cash Receipt details */}
            {invoice.type === 'Cash Receipt' ? (
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4 border-b pb-2">Payment Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Description</h4>
                    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                      <p className="text-gray-800 dark:text-gray-200">{invoice.formData.description || 'No description'}</p>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Amount</h4>
                    <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                      <p className="text-xl font-bold text-gray-800 dark:text-gray-200 font-mono">
                        {formatCurrency(invoice.total, displayCurrencySymbol)}
                      </p>
                    </div>
                  </div>
                </div>
                {invoice.formData.paymentMethod && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Payment Method</h4>
                    <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                      <p className="text-gray-800 dark:text-gray-200">{invoice.formData.paymentMethod}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto mb-6">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
                      <th className="p-3 text-center text-sm font-medium">Qty</th>
                      <th className="p-3 text-left text-sm font-medium">Description</th>
                      <th className="p-3 text-right text-sm font-medium">Unit Price</th>
                      <th className="p-3 text-right text-sm font-medium">Amount</th>
                      <th className="p-3 text-right text-sm font-medium">Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(invoice.formData.items || []).map((item: any, idx: number) => (
                      <tr key={idx} className="border-b dark:border-gray-700 even:bg-gray-50 dark:even:bg-gray-800/50">
                        <td className="p-3 text-center text-gray-800 dark:text-gray-300">{item.qty || 1}</td>
                        <td className="p-3 text-left text-gray-800 dark:text-gray-300">{item.description || 'No description'}</td>
                        <td className="p-3 text-right font-monospace text-gray-800 dark:text-gray-300">
                          {formatCurrency(item.unitPrice || item.amount || 0, displayCurrencySymbol)}
                        </td>
                        <td className="p-3 text-right font-monospace text-gray-800 dark:text-gray-300">
                          {formatCurrency(item.amount || 0, displayCurrencySymbol)}
                        </td>
                        <td className="p-3 text-right font-monospace text-gray-800 dark:text-gray-300">
                          {formatCurrency(item.tax || 0, displayCurrencySymbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totals */}
            {invoice.type !== 'Cash Receipt' && (
              <div className="flex justify-end mb-6">
                <div className="w-full md:w-1/2">
                  <table className="w-full">
                    <tbody>
                      <tr>
                        <td className="p-2 text-right font-medium text-gray-800 dark:text-gray-300">Subtotal:</td>
                        <td className="p-2 text-right font-monospace text-gray-800 dark:text-gray-300">
                          {formatCurrency(invoice.subtotal || 0, displayCurrencySymbol)}
                        </td>
                      </tr>
                      {invoice.tax && (
                        <tr>
                          <td className="p-2 text-right font-medium text-gray-800 dark:text-gray-300">Tax:</td>
                          <td className="p-2 text-right font-monospace text-gray-800 dark:text-gray-300">
                            {formatCurrency(invoice.tax || 0, displayCurrencySymbol)}
                          </td>
                        </tr>
                      )}
                      {invoice.discount && (
                        <tr>
                          <td className="p-2 text-right font-medium text-gray-800 dark:text-gray-300">Discount:</td>
                          <td className="p-2 text-right font-monospace text-gray-800 dark:text-gray-300">
                            -{formatCurrency(invoice.discount || 0, displayCurrencySymbol)}
                          </td>
                        </tr>
                      )}
                      {invoice.shipping && (
                        <tr>
                          <td className="p-2 text-right font-medium text-gray-800 dark:text-gray-300">Shipping:</td>
                          <td className="p-2 text-right font-mono text-gray-800 dark:text-gray-300">
                            {formatCurrency(invoice.shipping || 0, displayCurrencySymbol)}
                          </td>
                        </tr>
                      )}
                      <tr className="bg-gray-100 dark:bg-gray-800">
                        <td className="p-2 text-right font-bold text-gray-900 dark:text-white text-lg">Total:</td>
                        <td className="p-2 text-right font-mono font-bold text-gray-900 dark:text-white text-lg">
                          {formatCurrency(invoice.total, displayCurrencySymbol)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Terms & Conditions */}
            {invoice.terms && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 border-b pb-1">{displayTermsLabel}</h3>
                <div className="text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg text-sm">
                  {invoice.terms}
                </div>
              </div>
            )}

            {/* Signature */}
            <div className="mt-8 flex justify-end">
              <div className="text-right">
                {invoice.signature && isValidImage(invoice.signature) && !signatureError ? (
                  <img
                    src={invoice.signature}
                    alt="Signature"
                    className="max-h-16 mb-2"
                    onError={() => setSignatureError(true)}
                  />
                ) : (
                  <div className="max-h-16 flex items-center justify-center text-gray-500 dark:text-gray-400 mb-2">
                    No signature available
                  </div>
                )}
                <div className="border-t border-gray-300 dark:border-gray-600 pt-1 text-sm text-gray-700 dark:text-gray-300">
                  Authorized Signature
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg font-medium text-gray-800 dark:text-gray-200 transition-colors order-2 sm:order-1"
          >
            Close
          </button>
          <button
            onClick={() => handlePrint(invoice)}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-lg shadow transition-all flex items-center gap-2 order-1 sm:order-2"
          >
            <FiPrinter className="w-4 h-4" />
            Print {invoice.type}
          </button>
        </div>
      </div>
    </div>
  );
}

// Main Dashboard Component
export default function InvoiceDashboard() {
  const [activeSection, setActiveSection] = useState<ActiveSection>("invoices");
  const [selectedType, setSelectedType] = useState<DocumentType | null>(null);
  const [formLevel, setFormLevel] = useState<FormLevel>("basic");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Load settings from localStorage or use defaults
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window !== 'undefined') {
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (savedSettings) {
        try {
          return JSON.parse(savedSettings);
        } catch (e) {
          console.error("Error parsing saved settings:", e);
        }
      }
    }
    return {
      currencySymbol: '₹',
      termsLabel: 'Terms & Conditions'
    };
  });

  // Load from localStorage
  useEffect(() => {
    try {
      const savedInvoices = localStorage.getItem(STORAGE_KEYS.INVOICES);
      const savedCustomers = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      const savedReports = localStorage.getItem(STORAGE_KEYS.REPORTS);

      if (savedInvoices) setInvoices(JSON.parse(savedInvoices));
      if (savedCustomers) setCustomers(JSON.parse(savedCustomers));
      if (savedReports) setReports(JSON.parse(savedReports));
    } catch (err) {
      console.error("Error loading data:", err);
    }
  }, []);

  // Save to localStorage whenever data changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
      localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(reports));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (err) {
      console.error("Error saving data:", err);
    }
  }, [invoices, customers, reports, settings]);

  const handleDocumentClick = useCallback((type: DocumentType) => {
    setSelectedType(type);
    setFormLevel("basic");
    setActiveSection("form");
    setEditingInvoice(null);
  }, []);

  const handleSectionChange = useCallback((section: ActiveSection) => {
    setActiveSection(section);
    if (section !== "form") {
      setSelectedType(null);
      setEditingInvoice(null);
    }
  }, []);

  const handleSaveSettings = (newSettings: Settings) => {
    setSettings(newSettings);
  };

  const handleClearData = () => {
    setInvoices([]);
    setCustomers([]);
    setReports([]);
    localStorage.removeItem(STORAGE_KEYS.INVOICES);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
    localStorage.removeItem(STORAGE_KEYS.REPORTS);
  };

  const handleCreateInvoice = (formData: any) => {
    const isCashReceipt = selectedType === "Cash Receipt";
    const paymentStatus = isCashReceipt
      ? "paid"
      : formData.paymentStatus || "unpaid";

    const customerName =
      formData.customerName ||
      formData.billTo?.split("\n")[0] ||
      "Unknown Customer";
    const customerEmail =
      formData.customerEmail || "no-email@example.com";

    const dueDate = isCashReceipt
      ? undefined
      : formData.dueDate ||
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];

    const status = calculateInvoiceStatus(dueDate, paymentStatus);

    let subtotal = 0;
    let tax = 0;
    let total = 0;

    if (isCashReceipt) {
      total = formData.amount || 0;
      subtotal = total * 0.9;
      tax = total * 0.1;
    } else {
      subtotal = (formData.items || []).reduce(
        (sum: number, item: any) => sum + (item.amount || 0),
        0
      );
      tax = (formData.items || []).reduce((sum: number, item: any) => {
        const amount = item.amount || 0;
        const taxRate = item.tax || 0;
        return sum + (amount * taxRate) / 100;
      }, 0);
      total = subtotal + tax;
      if (formData.discount) total -= formData.discount;
      if (formData.shipping) total += formData.shipping;
    }

    const documentNumber =
      formData.invoiceNumber ||
      formData.receiptNumber ||
      `${selectedType?.substring(0, 3).toUpperCase()}-${Date.now()
        .toString()
        .slice(-6)}`;

    const newInvoice: Invoice = {
      id: generateId(),
      type: selectedType!,
      number: documentNumber,
      date: formData.date || new Date().toISOString().split("T")[0],
      dueDate,
      validUntil: formData.validUntil,
      customer: customerName,
      email: customerEmail,
      total,
      status,
      paymentStatus,
      subtotal,
      tax,
      discount: formData.discount,
      shipping: formData.shipping,
      signature: formData.signature || "",
      logo: formData.logo || "",
      notes: formData.notes,
      terms: formData.termsText,
      formLevel,
      currencySymbol: settings.currencySymbol,
      termsLabel: settings.termsLabel,
      formData: {
        ...formData,
        paymentStatus,
        dueDate,
        subtotal,
        tax,
        total,
      },
    };

    setInvoices((prev) => [newInvoice, ...prev]);

    setCustomers((prev) => {
      const existing = prev.find((c) => c.name === customerName);
      if (existing) {
        return prev.map((c) =>
          c.name === customerName
            ? {
              ...c,
              documents: c.documents + 1,
              payments:
                paymentStatus === "paid" || paymentStatus === "partially_paid"
                  ? c.payments + 1
                  : c.payments,
              paidAmount:
                c.paidAmount +
                (paymentStatus === "paid"
                  ? total
                  : paymentStatus === "partially_paid"
                    ? total * 0.5
                    : 0),
              totalAmount: c.totalAmount + total,
            }
            : c
        );
      }
      return [
        ...prev,
        {
          id: `cust_${Date.now()}`,
          name: customerName,
          email: customerEmail,
          documents: 1,
          payments:
            paymentStatus === "paid" || paymentStatus === "partially_paid"
              ? 1
              : 0,
          paidAmount:
            paymentStatus === "paid"
              ? total
              : paymentStatus === "partially_paid"
                ? total * 0.5
                : 0,
          totalAmount: total,
        },
      ];
    });

    const newReport: Report = {
      id: newInvoice.id,
      customer: customerName,
      document: selectedType!,
      number: newInvoice.number,
      date: newInvoice.date,
      subtotal,
      tax,
      paidAmount:
        paymentStatus === "paid"
          ? total
          : paymentStatus === "partially_paid"
            ? total * 0.5
            : 0,
      total,
      status,
      currencySymbol: settings.currencySymbol,
    };
    setReports((prev) => [newReport, ...prev]);

    setActiveSection("invoices");
  };

  const handleUpdateInvoice = (formData: any) => {
    if (!editingInvoice) return;

    const isCashReceipt = editingInvoice.type === "Cash Receipt";
    const paymentStatus = isCashReceipt
      ? "paid"
      : formData.paymentStatus || editingInvoice.paymentStatus;

    const customerName =
      formData.customerName ||
      formData.billTo?.split("\n")[0] ||
      editingInvoice.customer;
    const customerEmail =
      formData.customerEmail || editingInvoice.email;

    const dueDate = isCashReceipt
      ? undefined
      : formData.dueDate || editingInvoice.dueDate;

    const status = calculateInvoiceStatus(dueDate, paymentStatus);

    let subtotal = 0,
      tax = 0,
      total = 0;

    if (isCashReceipt) {
      total = formData.amount || editingInvoice.total;
      subtotal = total * 0.9;
      tax = total * 0.1;
    } else {
      subtotal = (formData.items || []).reduce(
        (sum: number, item: any) => sum + (item.amount || 0),
        0
      );
      tax = (formData.items || []).reduce((sum: number, item: any) => {
        const amount = item.amount || 0;
        const taxRate = item.tax || 0;
        return sum + (amount * taxRate) / 100;
      }, 0);
      total = subtotal + tax;
      if (formData.discount) total -= formData.discount;
      if (formData.shipping) total += formData.shipping;
    }

    const updatedInvoice: Invoice = {
      ...editingInvoice,
      number:
        formData.invoiceNumber ||
        formData.receiptNumber ||
        editingInvoice.number,
      dueDate,
      validUntil: formData.validUntil,
      customer: customerName,
      email: customerEmail,
      total,
      status,
      paymentStatus,
      subtotal,
      tax,
      discount: formData.discount,
      shipping: formData.shipping,
      signature: formData.signature || editingInvoice.signature || "",
      logo: formData.logo || editingInvoice.logo || "",
      notes: formData.notes,
      terms: formData.termsText,
      formLevel,
      currencySymbol: settings.currencySymbol,
      termsLabel: settings.termsLabel,
      formData: { ...editingInvoice.formData, ...formData, subtotal, tax, total },
    };

    setInvoices((prev) =>
      prev.map((inv) => (inv.id === editingInvoice.id ? updatedInvoice : inv))
    );

    setReports((prev) =>
      prev.map((r) =>
        r.id === editingInvoice.id
          ? {
            ...r,
            customer: customerName,
            document: editingInvoice.type,
            number: updatedInvoice.number,
            subtotal,
            tax,
            paidAmount:
              paymentStatus === "paid"
                ? total
                : paymentStatus === "partially_paid"
                  ? total * 0.5
                  : 0,
            total,
            status,
          }
          : r
      )
    );

    setActiveSection("invoices");
    setEditingInvoice(null);
  };

  const handleDeleteInvoice = (id: string) => {
    const invoice = invoices.find((i) => i.id === id);
    if (!invoice) return;

    if (confirm(`Are you sure you want to delete ${invoice.type} ${invoice.number}?`)) {
      setInvoices((prev) => prev.filter((i) => i.id !== id));
      setReports((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setSelectedType(invoice.type);
    setFormLevel(invoice.formLevel || "basic");
    setActiveSection("form");
  };

  const FormComponent = selectedType ? formComponents[selectedType] : undefined;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-900 py-6 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <TopNavigation
          onDocumentClick={handleDocumentClick}
          selectedType={selectedType}
          onClearData={handleClearData}
          onOpenSettings={() => setShowSettingsModal(true)}
        />
        <SectionTabs
          activeSection={activeSection}
          handleSectionChange={handleSectionChange}
          selectedType={selectedType}
        />

        <div className="flex-1 w-full">
          {activeSection === "form" && selectedType ? (
            <FormView
              selectedType={selectedType}
              formLevel={formLevel}
              setFormLevel={setFormLevel}
              FormComponent={FormComponent}
              initialData={editingInvoice?.formData}
              onSave={editingInvoice ? handleUpdateInvoice : handleCreateInvoice}
              onCancel={() => setActiveSection("invoices")}
              currencySymbol={settings.currencySymbol}
              termsLabel={settings.termsLabel}
            />
          ) : (
            <div className="flex-1 h-full flex flex-col">
              {activeSection === "invoices" && (
                <InvoicesSection
                  invoices={invoices}
                  onView={setViewingInvoice}
                  onEdit={handleEditInvoice}
                  onDelete={handleDeleteInvoice}
                  currencySymbol={settings.currencySymbol}
                />
              )}
              {activeSection === "customers" && (
                <CustomersSection customers={customers} invoices={invoices} />
              )}
              {activeSection === "reports" && (
                <ReportsSection
                  reports={reports}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {viewingInvoice && (
                <InvoicePreviewModal
                  invoice={viewingInvoice}
                  onClose={() => setViewingInvoice(null)}
                  currencySymbol={settings.currencySymbol}
                  termsLabel={settings.termsLabel}
                />
              )}

              <SettingsModal
                isOpen={showSettingsModal}
                onClose={() => setShowSettingsModal(false)}
                settings={settings}
                onSave={handleSaveSettings}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}