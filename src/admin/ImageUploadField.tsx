import React, { useId, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = '/uploads/... or https://...',
}: ImageUploadFieldProps) {
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const res = await api.uploadImage(file);
      onChange(res.url);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-xs font-semibold text-[#143B28]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={fieldId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 text-xs rounded-lg border border-emerald-300 bg-[#F6FCF8] text-[#143B28] focus:border-[#16A34A] focus:outline-none"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={`Upload ${label}`}
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-emerald-300 bg-[#D9F3E3] text-[#143B28] hover:border-[#16A34A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Clear image"
            aria-label={`Clear ${label}`}
            className="p-2 rounded-lg border border-emerald-200 text-[#47765E] hover:text-red-600 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      {value && (
        <div className="mt-2 w-28 h-20 rounded-lg border border-emerald-200 overflow-hidden bg-[#F6FCF8]">
          <img
            src={value}
            alt="Preview"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
    </div>
  );
}
