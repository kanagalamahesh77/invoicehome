'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Dialog } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';

export default function LogoModal({
  selectedFile,
  isOpen,
  onClose,
}: {
  selectedFile?: File;
  isOpen: boolean;
  onClose: (file?: File) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | undefined>(selectedFile);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create preview URLs safely
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  // Sync with parent's selectedFile
  useEffect(() => {
    setFile(selectedFile);
    setError(null);
  }, [selectedFile]);

  // Image compression with error handling
  const compressImage = useCallback(async (file: File, quality: number): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject(new Error('Canvas context not available'));
            return;
          }

          // Maintain aspect ratio for logos
          const maxWidth = 800;
          const scale = Math.min(maxWidth / img.width, 1);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          
          canvas.toBlob(
            blob => {
              if (!blob) {
                reject(new Error('Compression failed'));
                return;
              }
              
              // Check file size (5MB limit)
              if (blob.size > 5 * 1024 * 1024) {
                reject(new Error('File size too large after compression'));
                return;
              }
              
              resolve(new File([blob], file.name, {
                type: file.type || 'image/png',
                lastModified: Date.now(),
              }));
            },
            file.type || 'image/png',
            quality
          );
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFile = e.target.files?.[0];
    if (!newFile) return;
    
    // Reset state
    setError(null);
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'];
    if (!validTypes.includes(newFile.type)) {
      setError('Invalid file type. Use JPG, PNG, SVG, or WEBP.');
      return;
    }

    // Validate file size
    if (newFile.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5MB limit');
      return;
    }

    try {
      setIsProcessing(true);
      
      // Skip compression for SVG files
      if (newFile.type === 'image/svg+xml') {
        setFile(newFile);
      } else {
        const compressedFile = await compressImage(newFile, 0.8);
        setFile(compressedFile);
      }
    } catch (err) {
      console.error('Processing error:', err);
      setError(err instanceof Error ? err.message : 'Image processing failed');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = () => {
    setFile(undefined);
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Dialog 
      open={isOpen} 
      onClose={() => onClose()} 
      className="fixed inset-0 z-50 overflow-y-auto"
    >
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" aria-hidden="true" />
      
      <div className="flex min-h-screen items-center justify-center p-4">
        <Dialog.Panel className="relative w-full max-w-md rounded-2xl bg-white shadow-xl dark:bg-gray-800 mx-2 sm:mx-4">
          {/* Header */}
          <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
            <Dialog.Title className="text-lg font-bold text-gray-800 sm:text-xl dark:text-white">
              Select Logo
            </Dialog.Title>
            <button
              onClick={() => onClose()}
              className="rounded-full p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-300"
              aria-label="Close"
            >
              <XMarkIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 sm:p-5">
            {/* Upload Input */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2 dark:text-gray-300">
                Upload Logo
              </label>
              <div className="relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/svg+xml, image/webp"
                  onChange={handleFileChange}
                  disabled={isProcessing}
                  className="block w-full text-xs sm:text-sm border border-gray-300 rounded-lg px-3 py-2.5 shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none file:mr-2 file:py-1.5 file:px-3 file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed dark:file:bg-gray-700 dark:file:text-gray-300 dark:file:hover:bg-gray-600 dark:border-gray-600"
                />
              </div>
              <p className="text-xs text-gray-500 mt-2 dark:text-gray-400">
                Logo must be a PNG, JPG, SVG, or WEBP image under 5 MB.
              </p>
            </div>

            {/* Status Indicators */}
            {isProcessing && (
              <div className="flex items-center justify-center p-4 mb-4 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500"></div>
                <span className="ml-3 text-sm text-blue-700 dark:text-blue-300">
                  Optimizing logo...
                </span>
              </div>
            )}

            {error && (
              <div className="text-red-500 text-sm p-3 mb-4 bg-red-50 rounded-lg dark:bg-red-900/30 dark:text-red-200">
                {error}
              </div>
            )}

            {/* Preview */}
            {previewUrl && !isProcessing && (
              <div className="relative mb-4">
                <div className="border border-gray-300 rounded-lg bg-gray-50 flex items-center justify-center p-6 dark:bg-gray-700/50 dark:border-gray-600">
                  <img
                    src={previewUrl}
                    alt="Logo preview"
                    className="max-w-full max-h-[40vh] object-contain"
                  />
                </div>
                <button
                  onClick={handleRemoveImage}
                  disabled={isProcessing}
                  className="absolute top-3 right-3 bg-red-500 text-white hover:bg-red-600 rounded-full w-7 h-7 flex items-center justify-center text-base font-bold shadow-md transition-colors dark:bg-red-600 dark:hover:bg-red-700"
                  aria-label="Remove logo"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* File Info */}
            {file && file.name && !isProcessing && (
              <div className="flex items-center mb-5">
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm text-green-600 truncate dark:text-green-400">
                    Selected file: {file.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(file.size / 1024).toFixed(1)} 
                  </p>
                </div>
                <button
                  onClick={handleRemoveImage}
                  className="ml-2 text-sm text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                >
                  Change
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t dark:border-gray-700">
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                onClick={() => onClose()}
                className="flex-1 rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => onClose(file)}
                disabled={isProcessing}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-700 dark:hover:bg-blue-600"
              >
                Save Logo
              </button>
            </div>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
