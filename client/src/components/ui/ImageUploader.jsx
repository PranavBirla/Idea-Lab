import { useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export function ImageUploader({
  files = [],
  onChange,
  endpoint = '/uploads/images',
  fieldName = 'images',
  accept = 'image/jpeg,image/png,image/webp',
  maxFiles = 6,
  label = 'Upload photos',
  helper = 'JPEG, PNG, or WEBP up to 5 MB each.',
}) {
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const handleSelect = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    if (files.length + selected.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed.`);
      return;
    }

    const formData = new FormData();
    selected.forEach((f) => formData.append(fieldName, f));

    setUploading(true);
    try {
      const { data } = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = data?.data?.files || [];
      onChange([...files, ...uploaded]);
      toast.success(`${uploaded.length} file(s) uploaded`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to upload file'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeAt = (idx) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      {label && <p className="text-sm font-medium text-[#1F2421]">{label}</p>}
      <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C9C1B3] bg-[#FAF8F5] px-4 py-6 text-center cursor-pointer hover:bg-[#F3EFE8] transition-colors">
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin text-[#2F6F5E] mb-2" />
        ) : (
          <Upload className="h-5 w-5 text-[#2F6F5E] mb-2" />
        )}
        <span className="text-sm font-medium text-[#1F2421]">
          {uploading ? 'Uploading...' : 'Click to choose files'}
        </span>
        <span className="text-xs text-[#6B736E] mt-0.5">{helper}</span>
        <input
          type="file"
          multiple
          accept={accept}
          onChange={handleSelect}
          disabled={uploading || files.length >= maxFiles}
          className="hidden"
        />
      </label>

      {files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {files.map((file, idx) => (
            <div
              key={`${file.url}-${idx}`}
              className="relative group rounded-lg border border-[#E4DFD7] bg-white overflow-hidden aspect-[4/3]"
            >
              {file.mimeType === 'application/pdf' || file.url?.endsWith('.pdf') ? (
                <div className="flex h-full items-center justify-center p-3 text-xs text-[#525B56]">
                  PDF Document #{idx + 1}
                </div>
              ) : (
                <img
                  src={file.url}
                  alt={file.caption || `Upload ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="absolute top-1.5 right-1.5 rounded-md bg-black/65 p-1 text-white hover:bg-black"
                aria-label="Remove file"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

