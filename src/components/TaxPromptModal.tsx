'use client';

import { Dialog } from '@headlessui/react';
import React, { useState, useEffect, useCallback } from 'react';
import {
  XMarkIcon,
  PlusIcon,
  TrashIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

interface TaxEntry {
  rate: string;
  name: string;
  isCompound: boolean;
}

interface TaxPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entries: TaxEntry[]) => void;
}

export default function TaxPromptModal({
  isOpen,
  onClose,
  onSave,
}: TaxPromptModalProps) {
  const [taxes, setTaxes] = useState<TaxEntry[]>([
    { rate: '', name: '', isCompound: false },
  ]);
  const [errors, setErrors] = useState<
    Array<{ rate?: string; name?: string }>
  >([]);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = useCallback(() => {
    setTaxes([{ rate: '', name: '', isCompound: false }]);
    setErrors([]);
    setHasChanges(false);
  }, []);

  const handleChange = useCallback(
    (index: number, field: keyof TaxEntry, value: string | boolean) => {
      setTaxes((prev) => {
        const updated = [...prev];
        updated[index] = { ...updated[index], [field]: value };
        return updated;
      });

      setErrors((prev) => {
        const newErrors = [...prev];
        if (newErrors[index]) {
          if (field === 'rate') newErrors[index] = { ...newErrors[index], rate: undefined };
          if (field === 'name') newErrors[index] = { ...newErrors[index], name: undefined };
        }
        return newErrors;
      });

      if (!hasChanges) setHasChanges(true);
    },
    [hasChanges]
  );

  const handleAddTax = useCallback(() => {
    setTaxes((prev) => [...prev, { rate: '', name: '', isCompound: false }]);
    setErrors((prev) => [...prev, {}]);
    setHasChanges(true);
  }, []);

  const handleRemoveTax = useCallback(
    (index: number) => {
      if (taxes.length === 1) return;

      setTaxes((prev) => {
        const updated = [...prev];
        updated.splice(index, 1);
        return updated;
      });

      setErrors((prev) => {
        const newErrors = [...prev];
        newErrors.splice(index, 1);
        return newErrors;
      });

      setHasChanges(true);
    },
    [taxes.length]
  );

  const validateForm = useCallback(() => {
    const newErrors = taxes.map((tax) => {
      const error: { rate?: string; name?: string } = {};

      // Validate rate
      if (!tax.rate.trim()) {
        error.rate = 'Tax rate is required';
      } else if (!/^\d+(\.\d{1,2})?$/.test(tax.rate)) {
        error.rate = 'Invalid tax rate format';
      } else if (parseFloat(tax.rate) > 100) {
        error.rate = 'Rate cannot exceed 100%';
      } else if (parseFloat(tax.rate) <= 0) {
        error.rate = 'Rate must be greater than 0';
      }

      // Validate name
      if (!tax.name.trim()) {
        error.name = 'Tax name is required';
      } else if (tax.name.length > 20) {
        error.name = 'Name too long (max 20 chars)';
      }

      return error;
    });

    setErrors(newErrors);
    return newErrors.every((error) => !error.rate && !error.name);
  }, [taxes]);

  const handleSave = useCallback(() => {
    if (!validateForm()) return;
    onSave(taxes);
    onClose();
  }, [onSave, onClose, taxes, validateForm]);

  const handleRateChange = (index: number, value: string) => {
    // Prevent invalid leading zeros
    if (value === '00') value = '0';
    if (value.startsWith('0') && value.length > 1 && !value.includes('.')) {
      value = value.replace(/^0+/, '');
    }

    // Allow only numbers with up to 2 decimals
    if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
      handleChange(index, 'rate', value);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      className="fixed inset-0 z-50 overflow-y-auto"
    >
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-sm"
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div className="flex min-h-screen items-center justify-center p-4">
        <Dialog.Panel className="relative w-full max-w-md rounded-2xl bg-white shadow-xl dark:bg-gray-800 mx-2 sm:mx-4">
          {/* Header */}
          <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
            <Dialog.Title className="text-lg font-bold text-gray-800 sm:text-xl dark:text-white">
              Tax Configuration
            </Dialog.Title>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300"
              aria-label="Close"
            >
              <XMarkIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-5">
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-start">
              <InformationCircleIcon className="h-5 w-5 text-blue-500 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 ml-2">
                Compound taxes are calculated on the base amount plus previous
                taxes
              </p>
            </div>

            <div className="max-h-[50vh] overflow-y-auto pr-2">
              <AnimatePresence>
                {taxes.map((tax, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mb-4 space-y-3 rounded-lg border border-gray-200 dark:border-gray-700 p-4 last:mb-0 bg-white dark:bg-gray-700/30"
                  >
                    {/* Tax Header */}
                    <div className="flex justify-between items-start">
                      <h3 className="font-medium text-gray-700 dark:text-gray-300 text-sm">
                        Tax #{index + 1}
                      </h3>
                      {taxes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTax(index)}
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          aria-label="Remove tax"
                        >
                          <TrashIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                      )}
                    </div>

                    {/* Tax Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_24px_120px] gap-3">
                      {/* Name */}
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Tax Name
                        </label>
                        <input
                          type="text"
                          value={tax.name}
                          onChange={(e) =>
                            handleChange(index, 'name', e.target.value)
                          }
                          className={`w-full rounded-lg border p-2 focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white dark:border-gray-600 text-sm ${
                            errors[index]?.name
                              ? 'border-red-500 focus:ring-red-500'
                              : 'border-gray-300'
                          }`}
                          placeholder="e.g. GST, VAT"
                          maxLength={20}
                        />
                        {errors[index]?.name && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {errors[index].name}
                          </p>
                        )}
                      </div>

                      {/* Divider */}
                      <div className="hidden sm:flex items-center justify-center mt-7">
                        <span className="text-gray-500">@</span>
                      </div>

                      {/* Rate */}
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Rate (%)
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={tax.rate}
                            onChange={(e) =>
                              handleRateChange(index, e.target.value)
                            }
                            className={`w-full rounded-lg border p-2 pl-8 focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white dark:border-gray-600 text-sm ${
                              errors[index]?.rate
                                ? 'border-red-500 focus:ring-red-500'
                                : 'border-gray-300'
                            }`}
                            placeholder="0.00"
                          />
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                            %
                          </span>
                        </div>
                        {errors[index]?.rate && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {errors[index].rate}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Compound Tax */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <div className="flex items-center">
                        <input
                          id={`compound-${index}`}
                          type="checkbox"
                          checked={tax.isCompound}
                          onChange={(e) =>
                            handleChange(index, 'isCompound', e.target.checked)
                          }
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600"
                        />
                        <label
                          htmlFor={`compound-${index}`}
                          className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 ml-2"
                        >
                          Compound Tax
                        </label>
                      </div>

                      {tax.isCompound && (
                        <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-0.5 rounded-full">
                          Applied on total
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t dark:border-gray-700">
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <div className="flex gap-2">
                <button
                  onClick={handleAddTax}
                  type="button"
                  className="flex items-center justify-center gap-1 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 px-3 py-2.5 text-sm font-medium text-indigo-700 dark:text-indigo-200 hover:bg-indigo-200 dark:hover:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                >
                  <PlusIcon className="h-4 w-4" />
                  <span>Add Tax</span>
                </button>

                <button
                  onClick={resetForm}
                  disabled={!hasChanges}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    hasChanges
                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white'
                      : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Reset
                </button>
              </div>

              <div className="flex gap-3 ml-auto">
                <button
                  onClick={onClose}
                  className="flex-1 rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  type="button"
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-md transition-all"
                >
                  Apply Taxes
                </button>
              </div>
            </div>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
