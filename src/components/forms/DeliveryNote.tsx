'use client';
import React, { useState, useRef, useEffect } from 'react';
import LogoModal from '../LogoModal';
import SignatureModal from '../SignatureModal';
import { PencilIcon, ChevronDownIcon, TrashIcon } from '@heroicons/react/24/solid';

type InvoiceItem = {
  qty: number;
  description: string;
  unitPrice: number;
  amount: number;
  tax: number;
};

type FormData = {
  from: string;
  billTo: string;
  shipTo: string;
  invoiceNumber: string;
  date: string;
  poNumber: string;
  dueDate: string;
  items: InvoiceItem[];
  termsLabel: string;
  termsText: string;
  logo: string;
  signature: string;
  currency: string;
};

// Helper function to format date as YYYY-MM-DD
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Calculate today's date and due date (14 days from today)
const today = new Date();
const dueDate = new Date(today);
dueDate.setDate(today.getDate() + 14);

const DEFAULT_FORM_DATA: FormData = {
  from: '',
  billTo: '',
  shipTo: '',
  invoiceNumber: '100',
  date: formatDate(today),
  poNumber: '',
  dueDate: formatDate(dueDate),
  items: [{ qty: 1, description: '', unitPrice: 0, amount: 0, tax: 0 }],
  termsLabel: 'Terms & Conditions',
  termsText: '',
  logo: '',
  signature: '',
  currency: '₹',
};

const CURRENCY_OPTIONS = [
  { symbol: '₹', name: 'Rupee' },
  { symbol: '$', name: 'Dollar' },
  { symbol: '€', name: 'Euro' },
  { symbol: '£', name: 'Pound' },
  { symbol: '¥', name: 'Yen' },
  { symbol: '₽', name: 'Ruble' },
  { symbol: '₩', name: 'Won' },
  { symbol: '₴', name: 'Hryvnia' },
  { symbol: '₪', name: 'Shekel' },
  { symbol: '₫', name: 'Dong' },
  { symbol: '฿', name: 'Baht' },
  { symbol: '₺', name: 'Lira' },
  { symbol: '₱', name: 'Peso' },
  { symbol: '₦', name: 'Naira' },
  { symbol: '₲', name: 'Guarani' },
  { symbol: '₡', name: 'Colon' },
  { symbol: '₵', name: 'Cedi' },
  { symbol: '₸', name: 'Tenge' },
];

type FormErrors = {
  from?: string;
  billTo?: string;
  logo?: string;
  invoiceNumber?: string;
  date?: string;
  signature?: string;
  dueDate?: string;
  items?: Array<{
    description?: string;
    qty?: string;
    unitPrice?: string;
    amount?: string;
    tax?: string;
  }>;
};

export default function TaxInvoiceForm({
  level,
  onSave,
  initialData,
  onLogoUpload,
  onSignatureUpload
}: {
  level: 'basic' | 'advanced';
  onSave: (data: FormData) => void;
  initialData?: FormData;
  onLogoUpload?: (file: File) => void;
  onSignatureUpload?: (file: File) => void;
}) {
  // Initialize form data with proper default values - only on first render
  const [formData, setFormData] = useState<FormData>(() => {
    if (initialData) {
      return {
        ...DEFAULT_FORM_DATA,
        ...initialData,
        items: initialData.items?.map(item => ({
          qty: item.qty || 0,
          description: item.description || '',
          unitPrice: item.unitPrice || 0,
          amount: item.amount || 0,
          tax: item.tax || 0
        })) || DEFAULT_FORM_DATA.items
      };
    }
    return DEFAULT_FORM_DATA;
  });

  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const currencyDropdownRef = useRef<HTMLDivElement>(null);

  const [showTaxModal, setShowTaxModal] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showLogo, setShowLogo] = useState(false);
  const [newTaxRate, setNewTaxRate] = useState<number>(0);
  const [compoundTax, setCompoundTax] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number>(-1);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(event.target as Node)) {
        setShowCurrencyDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const validateForm = () => {
    const newErrors: FormErrors = {};
    let isValid = true;

    if (!formData.from.trim()) {
      newErrors.from = 'From is required';
      isValid = false;
    }
    if (!formData.billTo.trim()) {
      newErrors.billTo = 'Bill To is required';
      isValid = false;
    }
    if (!formData.logo) {
      newErrors.logo = 'Logo is required';
      isValid = false;
    }
    if (!formData.invoiceNumber.trim()) {
      newErrors.invoiceNumber = 'Invoice # is required';
      isValid = false;
    }
    if (!formData.date) {
      newErrors.date = 'Date is required';
      isValid = false;
    }
    if (!formData.signature) {
      newErrors.signature = 'Signature is required';
      isValid = false;
    }

    // Advanced-specific validations
    if (level === 'advanced') {
      if (!formData.dueDate) {
        newErrors.dueDate = 'Due Date is required for advanced invoices';
        isValid = false;
      }
    }

    const itemErrors: Array<NonNullable<FormErrors['items']>[number]> = [];
    formData.items.forEach((item, index) => {
      const itemError: NonNullable<FormErrors['items']>[number] = {};

      if (!item.description.trim()) {
        itemError.description = 'Description is required';
        isValid = false;
      }

      if (level === 'advanced') {
        if (item.qty <= 0) {
          itemError.qty = 'Quantity must be greater than 0';
          isValid = false;
        }
        if (item.unitPrice <= 0) {
          itemError.unitPrice = 'Unit price must be greater than 0';
          isValid = false;
        }
      } else {
        if (item.amount <= 0) {
          itemError.amount = 'Amount must be greater than 0';
          isValid = false;
        }
      }

      // Allow empty tax (0) but validate if it's a number
      if (item.tax < 0) {
        itemError.tax = 'Tax cannot be negative';
        isValid = false;
      }

      itemErrors[index] = itemError;
    });

    if (itemErrors.length > 0) {
      newErrors.items = itemErrors;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: field === 'items' ? structuredClone(value) : value,
    }));
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: string) => {
    const updatedItems = [...formData.items];
    const item = { ...updatedItems[index] };

    if (field === 'description') {
      item.description = value;
    } else {
      // Handle empty string as 0 instead of NaN
      const parsedValue = value === '' ? 0 : parseFloat(value);
      item[field] = isNaN(parsedValue) ? 0 : parsedValue;

      if (level === 'advanced' && (field === 'qty' || field === 'unitPrice')) {
        item.amount = item.qty * item.unitPrice;
      }
    }

    updatedItems[index] = item;
    handleInputChange('items', updatedItems);
  };

  const addNewItem = () => {
    const newItems = [...formData.items, { qty: 1, description: '', unitPrice: 0, amount: 0, tax: 0 }];
    handleInputChange('items', newItems);
  };

  const removeItem = (index: number) => {
    const updatedItems = formData.items.filter((_, i) => i !== index);
    handleInputChange('items', updatedItems);
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((total, item) => {
      return total + (item.amount || 0);
    }, 0);
  };

  const calculateTax = () => {
    return formData.items.reduce((total, item) => {
      const amount = item.amount || 0;
      const taxRate = item.tax || 0;
      return total + (amount * taxRate / 100);
    }, 0);
  };

  const calculateTotal = () => calculateSubtotal() + calculateTax();

  const saveNewTax = () => {
    if (editingItemIndex >= 0) {
      const updatedItems = [...formData.items];
      if (editingItemIndex < updatedItems.length) {
        // Set tax rate to 1 if compound tax is selected and no rate is set
        const finalRate = (newTaxRate === 0) && compoundTax ? 1 : newTaxRate;
        updatedItems[editingItemIndex].tax = finalRate;
        handleInputChange('items', updatedItems);
      }
    }

    setShowTaxModal(false);
    setNewTaxRate(0);
    setCompoundTax(false);
    setEditingItemIndex(-1);
  };

  const handleSave = () => {
    if (validateForm()) {
      onSave(formData);
    }
  };

  const handleCompoundTaxChange = (checked: boolean) => {
    setCompoundTax(checked);

    // Set tax rate to 1% if compound tax is checked and no rate is set
    if (checked && newTaxRate === 0) {
      setNewTaxRate(1);
    }
  };

  const handleLogoSelect = (file: File | undefined) => {
    if (file && onLogoUpload) {
      onLogoUpload(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData(prev => ({
          ...prev,
          logo: e.target?.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
    setShowLogo(false);
  };

  const handleSignatureSelect = (file: File | undefined) => {
    if (file && onSignatureUpload) {
      onSignatureUpload(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData(prev => ({
          ...prev,
          signature: e.target?.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
    setShowModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4">
      <div className="bg-gradient-to-br from-teal-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 shadow-xl rounded-2xl p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Delivery From</span>
              <textarea
                className={`mt-1 block w-full border dark:text-gray-100 ${errors.from ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                  } rounded-lg p-3 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                rows={4}
                placeholder="Your Company or Name Address"
                value={formData.from}
                onChange={(e) => handleInputChange('from', e.target.value)}
              />
              {errors.from && <p className="text-red-500 text-sm mt-1">{errors.from}</p>}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Deliver To</span>
              <textarea
                className={`mt-1 block w-full border dark:text-gray-100 ${errors.billTo ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                  } rounded-lg p-3 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                rows={4}
                placeholder="Address for Delivery"
                value={formData.billTo}
                onChange={(e) => handleInputChange('billTo', e.target.value)}
              />
              {errors.billTo && <p className="text-red-500 text-sm mt-1">{errors.billTo}</p>}
            </label>
            {level === 'advanced' && (
              <label className="block">
                <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Ship To</span>
                <textarea
                  className="mt-1 block w-full border border-indigo-200 dark:border-gray-600 rounded-lg p-3 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 dark:text-gray-100"
                  rows={4}
                  placeholder="Your Customer's shipping address (optional)"
                  value={formData.shipTo}
                  onChange={(e) => handleInputChange('shipTo', e.target.value)}
                />
              </label>
            )}
          </div>

          {/* Logo Upload and Currency Selector */}
          <div className="space-y-4">
            <div>
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Logo</span>
              <button
                type="button"
                onClick={() => setShowLogo(true)}
                className={`relative w-full h-24 rounded-lg border-2 border-dashed ${errors.logo
                    ? 'border-red-500 dark:border-red-400'
                    : 'border-indigo-300 dark:border-indigo-500 hover:border-indigo-500 dark:hover:border-indigo-300'
                  } transition mt-1 bg-white/70 dark:bg-gray-700/50 flex items-center justify-center`}
              >
                {formData.logo ? (
                  <div className="relative w-full h-full">
                    <img
                      src={formData.logo}
                      alt="Logo"
                      className="w-full h-full object-contain p-2"
                    />
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInputChange('logo', '');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleInputChange('logo', '');
                        }
                      }}
                      className="absolute top-1 right-1 text-white bg-red-600 rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700 cursor-pointer select-none"
                      title="Remove logo"
                    >
                      &times;
                    </div>
                  </div>
                ) : (
                  <span className="text-center text-indigo-600 dark:text-indigo-300 text-sm font-medium">Select & Upload Logo</span>
                )}
              </button>
              {errors.logo && <p className="text-red-500 text-sm mt-1">{errors.logo}</p>}
            </div>

            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Delivery Note #</label>
              <input
                type="text"
                className={`w-full border dark:text-gray-100 ${errors.invoiceNumber ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                  } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                placeholder="Delivery Note Number"
                value={formData.invoiceNumber}
                onChange={(e) => handleInputChange('invoiceNumber', e.target.value)}
              />
              {errors.invoiceNumber && <p className="text-red-500 text-sm mt-1">{errors.invoiceNumber}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Delivery Note Date</label>
              <input
                type="date"
                className={`w-full border dark:text-gray-100 ${errors.date ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                  } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                value={formData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
              />
              {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date}</p>}
            </div>
            {level === 'advanced' && (
              <>
                <div>
                  <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">P.O.#</label>
                  <input
                    type="text"
                    className="w-full border border-indigo-200 dark:border-gray-600 rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500 dark:text-gray-100"
                    placeholder="Purchase Order (optional)"
                    value={formData.poNumber}
                    onChange={(e) => handleInputChange('poNumber', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Due Date</label>
                  <input
                    type="date"
                    className={`w-full border dark:text-gray-100 ${errors.dueDate ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                      } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                    value={formData.dueDate}
                    onChange={(e) => handleInputChange('dueDate', e.target.value)}
                  />
                  {errors.dueDate && <p className="text-red-500 text-sm mt-1">{errors.dueDate}</p>}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="space-y-4 border-t border-indigo-200 dark:border-indigo-900 pt-6">
          {formData.items.map((item, idx) => (
            <div
              key={idx}
              className={`grid grid-cols-12 gap-2 items-end mt-3 ${level === 'advanced' ? '' : ''}`}
            >
              {level === 'advanced' && (
                <div className="col-span-12 sm:col-span-1">
                  <label className="text-xs md:text-sm dark:text-indigo-300">Qty</label>
                  <input
                    type="number"
                    placeholder='1'
                    value={item.qty === 0 ? '' : item.qty}
                    min="1"
                    className={`w-full border dark:text-gray-100 ${errors.items?.[idx]?.qty ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                      } px-2 py-1 rounded bg-white/70 dark:bg-gray-700/50 focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                    onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                  />
                  {errors.items?.[idx]?.qty && (
                    <p className="text-red-500 text-xs mt-1">{errors.items?.[idx]?.qty}</p>
                  )}
                </div>
              )}
              <div className={level === 'advanced' ? 'col-span-12 sm:col-span-3' : 'col-span-12 sm:col-span-6'}>
                <label className="text-xs md:text-sm dark:text-indigo-300">Description</label>
                <input
                  type="text"
                  placeholder='Item Description'
                  value={item.description}
                  className={`w-full border dark:text-gray-100 ${errors.items?.[idx]?.description ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                    } px-2 py-1 rounded bg-white/70 dark:bg-gray-700/50 focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                  onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                />
                {errors.items?.[idx]?.description && (
                  <p className="text-red-500 text-xs mt-1">{errors.items?.[idx]?.description}</p>
                )}
              </div>
              {level === 'advanced' && (
                <div className="col-span-12 sm:col-span-2">
                  <label className="text-xs md:text-sm dark:text-indigo-300">Unit Price</label>
                  <input
                    type="number"
                    placeholder='0.00'
                    value={item.unitPrice === 0 ? '' : item.unitPrice}
                    min="0.01"
                    step="0.01"
                    className={`w-full border dark:text-gray-100 ${errors.items?.[idx]?.unitPrice ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                      } px-2 py-1 rounded bg-white/70 dark:bg-gray-700/50 focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                    onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                  />
                  {errors.items?.[idx]?.unitPrice && (
                    <p className="text-red-500 text-xs mt-1">{errors.items?.[idx]?.unitPrice}</p>
                  )}
                </div>
              )}
              <div className={level === 'advanced' ? 'col-span-12 sm:col-span-2' : 'col-span-12 sm:col-span-2'}>
                <label className="text-xs md:text-sm dark:text-indigo-300">Amount</label>
                <input
                  type="number"
                  placeholder='0.00'
                  value={item.amount === 0 ? '' : item.amount}
                  min="0.01"
                  step="0.01"
                  readOnly={level === 'advanced'}
                  className={`w-full border dark:text-gray-100 ${errors.items?.[idx]?.amount ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                    } px-2 py-1 rounded bg-white/70 dark:bg-gray-700/50 focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                  onChange={(e) =>
                    level === 'basic' && handleItemChange(idx, 'amount', e.target.value)
                  }
                />
                {errors.items?.[idx]?.amount && (
                  <p className="text-red-500 text-xs mt-1">{errors.items?.[idx]?.amount}</p>
                )}
              </div>
              <div className={level === 'advanced' ? 'col-span-12 sm:col-span-2' : 'col-span-12 sm:col-span-2'}>
                <label className="text-xs md:text-sm dark:text-indigo-300">Tax (%)</label>
                <input
                  type="number"
                  placeholder='add a tax'
                  value={item.tax === 0 ? '' : item.tax}
                  min="0"
                  className={`w-full border dark:text-gray-100 ${errors.items?.[idx]?.tax ? 'border-red-500 dark:border-red-400' : 'border-indigo-200 dark:border-gray-600'
                    } px-2 py-1 rounded bg-white/70 dark:bg-gray-700/50 focus:ring-1 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                  onClick={() => {
                    setEditingItemIndex(idx);
                    setNewTaxRate(formData.items[idx].tax);
                    setShowTaxModal(true);
                  }}
                  onChange={(e) => handleItemChange(idx, 'tax', e.target.value)}
                />
                {errors.items?.[idx]?.tax && (
                  <p className="text-red-500 text-xs mt-1">{errors.items?.[idx]?.tax}</p>
                )}
              </div>
              <div className="col-span-12 sm:col-span-1 text-right">
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-1"
                  title="Remove item"
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addNewItem}
          className="w-full bg-gradient-to-r from-indigo-500 to-teal-500 hover:from-indigo-600 hover:to-teal-600 text-white font-medium py-3 rounded-lg shadow-md transition-all duration-300 mt-4"
        >
          + Add New Item
        </button>

        {/* Totals */}
        <div className="flex justify-end pt-6">
          <div className="w-full md:w-2/3 lg:w-1/2 xl:w-1/3 bg-white/80 dark:bg-gray-700/50 p-4 rounded-xl border border-indigo-100 dark:border-gray-700 shadow-sm">
            <div className="flex justify-between py-2 text-indigo-800 dark:text-indigo-200">
              <span className="font-medium">Subtotal:</span>
              <span>{formData.currency} {calculateSubtotal().toFixed(2)}</span>
            </div>

            <div className="flex justify-between py-2 text-indigo-800 dark:text-indigo-200">
              <span className="font-medium">Tax:</span>
              <span>{formData.currency} {calculateTax().toFixed(2)}</span>
            </div>

            <div className="flex justify-between border-t border-indigo-200 dark:border-indigo-900 pt-2 text-indigo-900 dark:text-indigo-100">
              <span className="font-bold text-lg">Total:</span>
              <div className="flex items-center">
                <div className="relative mr-2" ref={currencyDropdownRef}>
                  <button
                    type="button"
                    className="flex items-center text-sm border border-indigo-300 dark:border-indigo-500 rounded-lg px-3 py-1 bg-white hover:bg-indigo-50 dark:bg-gray-700 dark:hover:bg-gray-600 shadow-sm"
                    onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                  >
                    <span className="mr-1">{formData.currency}</span>
                    <ChevronDownIcon className="w-4 h-4 text-indigo-500 dark:text-indigo-300" />
                  </button>

                  {showCurrencyDropdown && (
                    <div className="absolute z-10 mt-1 bg-white dark:bg-gray-700 border border-indigo-200 dark:border-gray-600 rounded-lg shadow-lg max-h-52 overflow-y-auto w-40">
                      {CURRENCY_OPTIONS.map(currency => (
                        <button
                          key={currency.symbol}
                          type="button"
                          className="flex items-center w-full px-4 py-2 hover:bg-indigo-50 dark:hover:bg-gray-600 text-left"
                          onClick={() => {
                            handleInputChange('currency', currency.symbol);
                            setShowCurrencyDropdown(false);
                          }}
                        >
                          <span className="mr-2">{currency.symbol}</span>
                          <span className="text-sm dark:text-gray-300">{currency.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="font-bold text-lg">
                  {formData.currency} {calculateTotal().toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Terms and Signature */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-start pt-6 border-t border-indigo-200 dark:border-indigo-900">
          <div>
            <div className="relative">
              <div className="flex items-center space-x-1 mb-1">
                <input
                  type="text"
                  className="font-medium text-indigo-700 dark:text-indigo-300 text-sm bg-transparent focus:outline-none border-none w-full"
                  value={formData.termsLabel}
                  onChange={(e) => handleInputChange('termsLabel', e.target.value)}
                />
                <PencilIcon className="w-5 h-5 text-indigo-500 dark:text-indigo-400 pointer-events-none flex-shrink-0" />
              </div>
              <textarea
                className="w-full border border-indigo-200 dark:border-gray-600 rounded-lg p-3 bg-white/70 dark:bg-gray-700/50 resize-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-500 dark:text-gray-100"
                rows={4}
                placeholder="Click here to edit terms..."
                value={formData.termsText}
                onChange={(e) => handleInputChange('termsText', e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-center md:justify-end">
            <div>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className={`relative w-40 h-40 rounded-xl border-2 ${errors.signature
                    ? 'border-red-500 dark:border-red-400'
                    : 'border-indigo-300 dark:border-indigo-500 hover:border-indigo-500 dark:hover:border-indigo-300'
                  } overflow-hidden bg-gradient-to-br from-teal-50 to-indigo-50 dark:from-gray-800 dark:to-indigo-900/30 transition mt-1 shadow-md`}
              >
                {formData.signature ? (
                  <div className="relative w-full h-full">
                    <img
                      src={formData.signature}
                      alt="Signature Preview"
                      className="w-full h-full object-contain p-2"
                    />
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInputChange('signature', '');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleInputChange('signature', '');
                        }
                      }}
                      className="absolute top-1 right-1 text-white bg-red-600 rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700 cursor-pointer select-none"
                      title="Remove signature"
                    >
                      &times;
                    </div>
                  </div>
                ) : (
                  <span className="text-center text-indigo-600 dark:text-indigo-300 text-sm font-medium flex items-center justify-center h-full">
                    Add Signature
                  </span>
                )}
              </button>
              {errors.signature && <p className="text-red-500 text-sm mt-1">{errors.signature}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 rounded-lg shadow-lg transition-all mt-6"
      >
        Save Delivery Note
      </button>

      {/* Modals */}
      <LogoModal
        isOpen={showLogo}
        selectedFile={undefined}
        onClose={handleLogoSelect}
      />

      <SignatureModal
        isOpen={showModal}
        selectedFile={undefined}
        onClose={handleSignatureSelect}
      />

      {showTaxModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex justify-center items-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-2xl max-w-sm w-full space-y-4 border border-indigo-100 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-indigo-800 dark:text-indigo-200">Tax Configuration</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tax Rate (%)
              </label>
              <input
                type="number"
                placeholder="Enter tax rate"
                className="w-full border border-indigo-200 dark:border-gray-600 px-3 py-2 rounded dark:bg-gray-700/50 dark:text-gray-100"
                value={newTaxRate === 0 ? '' : newTaxRate}
                onChange={(e) => {
                  const value = e.target.value;
                  setNewTaxRate(value === '' ? 0 : parseFloat(value));
                }}
              />
            </div>

            <div className="flex items-center dark:text-indigo-300">
              <input
                type="checkbox"
                className="mr-2"
                checked={compoundTax}
                onChange={(e) => handleCompoundTaxChange(e.target.checked)}
              />
              <label>Compound Tax (automatically sets to 1% if no rate is specified)</label>
            </div>

            <div className="pt-2 text-xs text-gray-500 dark:text-gray-400">
              {compoundTax ? "Compound taxes are applied on the total amount including previous taxes" : ""}
            </div>

            <div className="flex justify-between pt-4">
              <button
                className="text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-100 transition-colors"
                onClick={() => setShowTaxModal(false)}
              >
                Cancel
              </button>
              <button
                className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white px-4 py-2 rounded-lg shadow transition-all duration-300"
                onClick={saveNewTax}
              >
                Apply Tax
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}