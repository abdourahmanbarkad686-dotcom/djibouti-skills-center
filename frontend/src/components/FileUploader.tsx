import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL, getAccessToken } from '../services/apiClient';
import { formatFileSize } from '../utils/fileUtils';
import type { ApiError } from '../types';

type Purpose = 'VIDEO' | 'PDF' | 'AVATAR' | 'COURSE_THUMB' | 'CV' | 'CERT_PDF';

interface FileUploaderProps {
  purpose: Purpose;
  value: string | null;
  onChange: (url: string | null) => void;
  accept?: string;
  maxSizeMB?: number;
  className?: string;
}

const DEFAULTS: Record<Purpose, { accept: string; maxSizeMB: number }> = {
  VIDEO: {
    accept: 'video/mp4,video/webm,video/quicktime,video/x-matroska',
    maxSizeMB: 2048,
  },
  PDF: { accept: 'application/pdf', maxSizeMB: 200 },
  AVATAR: { accept: 'image/jpeg,image/png,image/webp,image/avif', maxSizeMB: 5 },
  COURSE_THUMB: { accept: 'image/jpeg,image/png,image/webp,image/avif', maxSizeMB: 2 },
  CV: { accept: 'application/pdf', maxSizeMB: 10 },
  CERT_PDF: { accept: 'application/pdf', maxSizeMB: 5 },
};

type UploadState = 'idle' | 'uploading' | 'uploaded' | 'error';

export function FileUploader({
  purpose,
  value,
  onChange,
  accept,
  maxSizeMB,
  className = '',
}: FileUploaderProps) {
  const { t } = useTranslation();
  const defaults = DEFAULTS[purpose];
  const acceptedTypes = accept ?? defaults.accept;
  const sizeLimitBytes = (maxSizeMB ?? defaults.maxSizeMB) * 1024 * 1024;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const [state, setState] = useState<UploadState>(value ? 'uploaded' : 'idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [uploadedSize, setUploadedSize] = useState<number | null>(null);

  function reset() {
    setState('idle');
    setProgress(0);
    setError(null);
    setUploadedName(null);
    setUploadedSize(null);
  }

  function pickFile() {
    fileInputRef.current?.click();
  }

  async function handleFile(file: File) {
    setError(null);

    if (file.size > sizeLimitBytes) {
      setError(
        t('upload.tooLarge', {
          defaultValue: 'File is too large (max {{max}} MB).',
          max: Math.round(sizeLimitBytes / 1024 / 1024),
        }) as string,
      );
      setState('error');
      return;
    }

    if (!acceptedTypes.split(',').includes(file.type)) {
      setError(
        t('upload.invalidType', {
          defaultValue: 'This file type is not accepted.',
        }) as string,
      );
      setState('error');
      return;
    }

    setState('uploading');
    setProgress(0);
    setUploadedName(file.name);
    setUploadedSize(file.size);

    try {
      const url = await uploadToBackend(file, purpose);
      onChange(url);
      setState('uploaded');
      setProgress(100);
    } catch (err) {
      console.error(err);
      setState('error');
      const msg =
        err instanceof Error && err.message
          ? err.message
          : (t('upload.failed', { defaultValue: 'Upload failed. Please try again.' }) as string);
      setError(msg);
    }
  }

  function uploadToBackend(file: File, purpose: Purpose): Promise<string> {
    return new Promise((resolve, reject) => {
      const token = getAccessToken();
      if (!token) {
        reject(new Error('Not authenticated'));
        return;
      }

      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;

      xhr.open('POST', `${API_BASE_URL}/uploads/direct?purpose=${purpose}`, true);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      xhr.onload = () => {
        xhrRef.current = null;

        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const body = JSON.parse(xhr.responseText) as {
              success: true;
              data: { url: string };
            };
            resolve(body.data.url);
          } catch {
            reject(new Error('Invalid server response'));
          }
          return;
        }

        // Try to extract backend error message
        try {
          const body = JSON.parse(xhr.responseText) as {
            success: false;
            error: ApiError['error'];
          };
          reject(new Error(body.error?.message ?? `Upload failed (HTTP ${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (HTTP ${xhr.status})`));
        }
      };

      xhr.onerror = () => {
        xhrRef.current = null;
        reject(
          new Error(
            (t('upload.networkError', {
              defaultValue: 'Network error during upload. Check your connection.',
            }) as string),
          ),
        );
      };

      xhr.onabort = () => {
        xhrRef.current = null;
        reject(new Error('Cancelled'));
      };

      xhr.send(formData);
    });
  }

  function cancelUpload() {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    reset();
  }

  function clear() {
    onChange(null);
    reset();
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) void handleFile(f);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) void handleFile(f);
  }

  const isVideo = purpose === 'VIDEO';
  const isPdf = purpose === 'PDF' || purpose === 'CV' || purpose === 'CERT_PDF';
  const isImage = purpose === 'AVATAR' || purpose === 'COURSE_THUMB';

  const formatHint = isVideo
    ? 'MP4, WebM, MOV, MKV'
    : isPdf
      ? 'PDF'
      : isImage
        ? 'JPG, PNG, WebP, AVIF'
        : '';

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptedTypes}
        onChange={handleInputChange}
        className="hidden"
      />

      {state === 'uploaded' && value && (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          {isVideo && (
            <div className="bg-black">
              <video src={value} controls className="w-full max-h-64" />
            </div>
          )}
          {isImage && (
            <div className="bg-gray-50 flex items-center justify-center p-4">
              <img src={value} alt="preview" className="max-h-40 rounded-lg" />
            </div>
          )}
          {isPdf && (
            <div className="bg-red-50 flex items-center justify-center p-8">
              <span className="text-5xl" aria-hidden="true">
                📄
              </span>
            </div>
          )}

          <div className="p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {uploadedName ?? value.split('/').pop()}
              </p>
              {uploadedSize !== null && (
                <p className="text-xs text-gray-500">{formatFileSize(uploadedSize)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={pickFile}
              className="shrink-0 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
            >
              {t('upload.replace', { defaultValue: 'Replace' })}
            </button>
            <button
              type="button"
              onClick={clear}
              className="shrink-0 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              {t('common.delete')}
            </button>
          </div>
        </div>
      )}

      {(state === 'idle' || state === 'error') && (
        <div
          onClick={pickFile}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragging
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-gray-50'
          }`}
        >
          <div className="text-4xl mb-2" aria-hidden="true">
            ☁️
          </div>
          <p className="text-sm font-medium text-gray-900">
            {t('upload.dropHere', { defaultValue: 'Drag & drop a file here' })}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {t('upload.orClick', { defaultValue: 'or click to select from your device' })}
          </p>
          <p className="mt-3 text-xs text-gray-400">
            {formatHint} ·{' '}
            {t('upload.upTo', {
              defaultValue: 'up to {{max}} MB',
              max: Math.round(sizeLimitBytes / 1024 / 1024),
            })}
          </p>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
        </div>
      )}

      {state === 'uploading' && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-900 truncate">
              {uploadedName}
            </p>
            <span className="text-sm font-medium text-blue-600">{progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
            <span>{uploadedSize !== null ? formatFileSize(uploadedSize) : ''}</span>
            <button
              type="button"
              onClick={cancelUpload}
              className="text-xs font-medium text-red-600 hover:underline"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}