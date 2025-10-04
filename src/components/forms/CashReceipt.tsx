"use client";

import React, { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { ChevronDownIcon } from "@heroicons/react/24/solid";

const LogoModal = dynamic(() => import("../LogoModal"), { ssr: false });
const SignatureModal = dynamic(() => import("../SignatureModal"), { ssr: false });

type PaymentMethod = typeof PAYMENT_METHODS[number];

type FormData = {
  from: string;
  billTo: string;
  receiptNumber: string;
  date: string;
  logo: string;
  signature: string;
  currency: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
};

type FormErrors = Partial<Record<keyof FormData, string>>;

interface CashReceiptProps {
  onSave: (data: FormData) => void;
  initialData?: Partial<FormData>;
  onLogoUpload?: (file: File) => Promise<string>;
  onSignatureUpload?: (file: File) => Promise<string>;
}

const PAYMENT_METHODS = [
  "Cash",
  "Credit Card",
  "Bank Transfer",
  "Cheque",
  "UPI",
  "Other",
] as const;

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

const formatDate = (date: Date): string => date.toISOString().split("T")[0];
const todayFormatted = formatDate(new Date());

const DEFAULT_FORM_DATA: FormData = {
  from: "",
  billTo: "",
  receiptNumber: "100",
  date: todayFormatted,
  logo: "",
  signature: "",
  currency: "₹",
  description: "",
  amount: 0,
  paymentMethod: "Cash",
};

export default function CashReceipt({
  onSave,
  initialData,
  onLogoUpload,
  onSignatureUpload,
}: CashReceiptProps) {
  const [formData, setFormData] = useState<FormData>({
    ...DEFAULT_FORM_DATA,
    ...initialData,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const currencyDropdownRef = useRef<HTMLDivElement>(null);
  const [showLogo, setShowLogo] = useState(false);
  const [showSignature, setShowSignature] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("cashReceiptForm");
    if (saved) {
      setFormData((prev) => ({ ...prev, ...JSON.parse(saved) }));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("cashReceiptForm", JSON.stringify(formData));
  }, [formData]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        currencyDropdownRef.current &&
        !currencyDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCurrencyDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const validateForm = (): FormErrors => {
    const newErrors: FormErrors = {};
    if (!formData.from.trim()) newErrors.from = "From is required";
    if (!formData.billTo.trim()) newErrors.billTo = "Bill To is required";
    if (!formData.receiptNumber.trim())
      newErrors.receiptNumber = "Receipt Number is required";
    if (!formData.date) newErrors.date = "Date is required";
    if (!formData.description.trim())
      newErrors.description = "Description is required";
    if (formData.amount <= 0 || isNaN(formData.amount))
      newErrors.amount = "Amount must be a positive number";
    return newErrors;
  };

  const isValid = Object.keys(validateForm()).length === 0;

  const handleInputChange = <K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSave = () => {
    const validation = validateForm();
    setErrors(validation);
    if (Object.keys(validation).length === 0) {
      onSave(formData);
      localStorage.removeItem("cashReceiptForm");
    }
  };

  const handleLogoSelect = async (file?: File) => {
    if (file) {
      try {
        if (onLogoUpload) {
          const uploadedUrl = await onLogoUpload(file);
          handleInputChange("logo", uploadedUrl);
        } else {
          const reader = new FileReader();
          reader.onload = (e) =>
            handleInputChange("logo", e.target?.result as string);
          reader.readAsDataURL(file);
        }
      } catch {
        console.error("Logo upload failed");
      }
    }
    setShowLogo(false);
  };

  const handleSignatureSelect = async (file?: File) => {
    if (file) {
      try {
        if (onSignatureUpload) {
          const uploadedUrl = await onSignatureUpload(file);
          handleInputChange("signature", uploadedUrl);
        } else {
          const reader = new FileReader();
          reader.onload = (e) =>
            handleInputChange("signature", e.target?.result as string);
          reader.readAsDataURL(file);
        }
      } catch {
        console.error("Signature upload failed");
      }
    }
    setShowSignature(false);
  };

  const calculateSubtotal = () => formData.amount;
  const calculateTotal = () => formData.amount;

  return (
    <div className="max-w-7xl mx-auto px-4">
      <div className="bg-gradient-to-br from-teal-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 shadow-xl rounded-2xl p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Received By</span>
              <textarea
                className={`mt-1 block w-full border dark:text-gray-100 ${
                  errors.from ? "border-red-500 dark:border-red-400" : "border-indigo-200 dark:border-gray-600"
                } rounded-lg p-3 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                rows={4}
                placeholder="Your Company or Name Address"
                value={formData.from}
                onChange={(e) => handleInputChange("from", e.target.value)}
              />
              {errors.from && <p className="text-red-500 text-sm mt-1">{errors.from}</p>}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Received From</span>
              <textarea
                className={`mt-1 block w-full border dark:text-gray-100 ${
                  errors.billTo ? "border-red-500 dark:border-red-400" : "border-indigo-200 dark:border-gray-600"
                } rounded-lg p-3 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                rows={4}
                placeholder="Your Customer's billing address"
                value={formData.billTo}
                onChange={(e) => handleInputChange("billTo", e.target.value)}
              />
              {errors.billTo && <p className="text-red-500 text-sm mt-1">{errors.billTo}</p>}
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Logo</span>
              <button
                type="button"
                onClick={() => setShowLogo(true)}
                className={`relative w-full h-24 rounded-lg border-2 border-dashed ${
                  errors.logo
                    ? "border-red-500 dark:border-red-400"
                    : "border-indigo-300 dark:border-indigo-500 hover:border-indigo-500 dark:hover:border-indigo-300"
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
                        handleInputChange("logo", "");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleInputChange("logo", "");
                        }
                      }}
                      className="absolute top-1 right-1 text-white bg-red-600 rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700 cursor-pointer select-none"
                      title="Remove logo"
                    >
                      &times;
                    </div>
                  </div>
                ) : (
                  <span className="text-center text-indigo-600 dark:text-indigo-300 text-sm font-medium">
                    Select & Upload Logo
                  </span>
                )}
              </button>
              {errors.logo && <p className="text-red-500 text-sm mt-1">{errors.logo}</p>}
            </div>

            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">No</label>
              <input
                type="text"
                className={`w-full border dark:text-gray-100 ${
                  errors.receiptNumber
                    ? "border-red-500 dark:border-red-400"
                    : "border-indigo-200 dark:border-gray-600"
                } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                placeholder="Cash receipt Number"
                value={formData.receiptNumber}
                onChange={(e) => handleInputChange("receiptNumber", e.target.value)}
              />
              {errors.receiptNumber && (
                <p className="text-red-500 text-sm mt-1">{errors.receiptNumber}</p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                Cash Receipt Date
              </label>
              <input
                type="date"
                className={`w-full border dark:text-gray-100 ${
                  errors.date ? "border-red-500 dark:border-red-400" : "border-indigo-200 dark:border-gray-600"
                } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
                value={formData.date}
                onChange={(e) => handleInputChange("date", e.target.value)}
              />
              {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date}</p>}
            </div>
          </div>
        </div>

        {/* For, Amount, and Payment Method in one row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-indigo-200 dark:border-indigo-900 pt-6">
          <div>
            <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">For</label>
            <input
              type="text"
              placeholder="Description"
              value={formData.description}
              className={`w-full border dark:text-gray-100 ${
                errors.description
                  ? "border-red-500 dark:border-red-400"
                  : "border-indigo-200 dark:border-gray-600"
              } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
              onChange={(e) => handleInputChange("description", e.target.value)}
            />
            {errors.description && (
              <p className="text-red-500 text-sm mt-1">{errors.description}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">Amount</label>
            <input
              type="number"
              placeholder="0.00"
              value={formData.amount === 0 ? "" : formData.amount}
              min="0.01"
              step="0.01"
              className={`w-full border dark:text-gray-100 ${
                errors.amount
                  ? "border-red-500 dark:border-red-400"
                  : "border-indigo-200 dark:border-gray-600"
              } rounded-lg px-3 py-2 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500`}
              onChange={(e) => handleInputChange("amount", Number(e.target.value))}
            />
            {errors.amount && <p className="text-red-500 text-sm mt-1">{errors.amount}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
              Payment Method
            </label>
            <select
              value={formData.paymentMethod}
              onChange={(e) =>
                handleInputChange("paymentMethod", e.target.value as PaymentMethod)
              }
              className="w-full rounded-lg border border-indigo-200 dark:border-gray-600 p-3 bg-white/70 dark:bg-gray-700/50 focus:ring-2 focus:ring-indigo-300 dark:focus:ring-indigo-500"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Totals Section */}
        <div className="flex justify-end pt-6">
          <div className="w-full md:w-2/3 lg:w-1/2 xl:w-1/3 bg-white/80 dark:bg-gray-700/50 p-4 rounded-xl border border-indigo-100 dark:border-gray-700 shadow-sm">
            <div className="flex justify-between py-2 text-indigo-800 dark:text-indigo-200">
              <span className="font-medium">Subtotal:</span>
              <span>
                {formData.currency} {calculateSubtotal().toFixed(2)}
              </span>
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
                      {CURRENCY_OPTIONS.map((currency) => (
                        <button
                          key={currency.symbol}
                          type="button"
                          className="flex items-center w-full px-4 py-2 hover:bg-indigo-50 dark:hover:bg-gray-600 text-left"
                          onClick={() => {
                            handleInputChange("currency", currency.symbol);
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

        {/* Terms and Signature - Right aligned */}
        <div className="flex justify-end pt-6 border-t border-indigo-200 dark:border-indigo-900">
          <div className="w-full md:w-1/2 lg:w-1/3">
            <button
              type="button"
              onClick={() => setShowSignature(true)}
              className={`relative w-full h-32 rounded-xl border-2 ${
                errors.signature
                  ? "border-red-500 dark:border-red-400"
                  : "border-indigo-300 dark:border-indigo-500 hover:border-indigo-500 dark:hover:border-indigo-300"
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
                      handleInputChange("signature", "");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleInputChange("signature", "");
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
            {errors.signature && (
              <p className="text-red-500 text-sm mt-1">{errors.signature}</p>
            )}
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={!isValid}
        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-3 rounded-lg shadow-lg transition-all mt-6"
        >
          Save Cash Receipt
        </button>
      </div>

      {/* Modals */}
      <LogoModal
        isOpen={showLogo}
        onClose={handleLogoSelect}
        selectedFile={undefined}
      />

      <SignatureModal
        isOpen={showSignature}
        onClose={handleSignatureSelect}
        selectedFile={undefined}
      />
    </div>
  );
}