import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL, getAccessToken } from '../services/apiClient';
import { formatFileSize } from '../utils/fileUtils';
import type { ApiError } from '../types';

interface VideoRecorderProps {
  value: string | null;
  onChange: (url: string | null) => void;
}

type RecState = 'idle' | 'requesting' | 'recording' | 'review' | 'uploading' | 'error';

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function VideoRecorder({ value, onChange }: VideoRecorderProps) {
  const { t } = useTranslation();
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [state, setState] = useState<RecState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const isSupported =
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined';

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function startRecording() {
    setError(null);
    setRecordedBlob(null);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    setElapsed(0);
    setState('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true,
      });
      streamRef.current = stream;

      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.muted = true;
        await videoPreviewRef.current.play().catch(() => {});
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
        setState('review');
      };

      recorder.start(1000);
      setState('recording');

      timerRef.current = window.setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      stopStream();
      setState('error');
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError(t('recorder.cameraDenied', {
          defaultValue: 'Camera/microphone permission was denied. Please allow access and try again.',
        }) as string);
      } else if (name === 'NotFoundError') {
        setError(t('recorder.noCamera', {
          defaultValue: 'No camera was detected. Please connect a webcam.',
        }) as string);
      } else {
        setError(t('recorder.startFailed', {
          defaultValue: 'Could not start recording. Please try again.',
        }) as string);
      }
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopStream();
  }

  function retake() {
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    setRecordedBlob(null);
    setElapsed(0);
    setProgress(0);
    setState('idle');
    setError(null);
  }

  async function useRecording() {
    if (!recordedBlob) return;

    setState('uploading');
    setProgress(0);
    setError(null);

    try {
      const file = new File([recordedBlob], `recording-${Date.now()}.webm`, {
        type: 'video/webm',
      });
      const url = await uploadBlob(file);
      onChange(url);
      setState('idle');
      // Keep preview visible by clearing local state
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
      setRecordedBlob(null);
    } catch (err) {
      setState('error');
      setError(
        err instanceof Error
          ? err.message
          : (t('recorder.uploadFailed', { defaultValue: 'Upload failed. Please try again.' }) as string),
      );
    }
  }

  function uploadBlob(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const token = getAccessToken();
      if (!token) {
        reject(new Error('Not authenticated'));
        return;
      }

      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE_URL}/uploads/direct?purpose=VIDEO`, true);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      xhr.onload = () => {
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

      xhr.onerror = () => reject(new Error('Network error during upload.'));
      xhr.send(formData);
    });
  }

  // ---------- Renders ----------

  if (!isSupported) {
    return (
      <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-6 text-center">
        <p className="text-sm font-medium text-yellow-900">
          {t('recorder.unsupported', {
            defaultValue: 'Your browser does not support in-browser recording.',
          })}
        </p>
        <p className="mt-1 text-xs text-yellow-700">
          {t('recorder.useChrome', {
            defaultValue: 'Please use Chrome, Edge, or Firefox. Or upload a pre-recorded file instead.',
          })}
        </p>
      </div>
    );
  }

  // Already has a value from a previous recording or upload
  if (value && state === 'idle') {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
        <div className="bg-black">
          <video src={value} controls className="w-full max-h-64" />
        </div>
        <div className="p-4 flex items-center justify-between gap-2">
          <p className="text-sm text-gray-700">
            ✓ {t('recorder.savedRecording', { defaultValue: 'Recording saved' })}
          </p>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            {t('common.delete')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {state === 'idle' && (
        <div className="text-center">
          <div className="text-4xl mb-3" aria-hidden="true">🎥</div>
          <p className="text-sm font-medium text-gray-900">
            {t('recorder.title', { defaultValue: 'Record with your camera' })}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {t('recorder.subtitle', {
              defaultValue: 'Best for short lessons (under 10 minutes). For longer videos, use the Upload tab.',
            })}
          </p>
          <button
            type="button"
            onClick={() => void startRecording()}
            className="mt-4 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700"
          >
            ● {t('recorder.start', { defaultValue: 'Start recording' })}
          </button>
        </div>
      )}

      {state === 'requesting' && (
        <div className="text-center py-8">
          <p className="text-sm text-gray-600">
            {t('recorder.requesting', { defaultValue: 'Waiting for camera permission…' })}
          </p>
        </div>
      )}

      {state === 'recording' && (
        <div>
          <div className="relative bg-black rounded-lg overflow-hidden">
            <video
              ref={videoPreviewRef}
              muted
              playsInline
              className="w-full aspect-video"
            />
            <div className="absolute top-3 start-3 flex items-center gap-2 rounded-full bg-red-600 text-white px-3 py-1 text-xs font-medium">
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
              REC {formatDuration(elapsed)}
            </div>
          </div>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={stopRecording}
              className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
            >
              ■ {t('recorder.stop', { defaultValue: 'Stop recording' })}
            </button>
          </div>
        </div>
      )}

      {state === 'review' && recordedUrl && (
        <div>
          <div className="bg-black rounded-lg overflow-hidden">
            <video src={recordedUrl} controls className="w-full aspect-video" />
          </div>
          {recordedBlob && (
            <p className="mt-2 text-xs text-gray-500 text-center">
              {t('recorder.duration', { defaultValue: 'Duration:' })} {formatDuration(elapsed)} ·{' '}
              {formatFileSize(recordedBlob.size)}
            </p>
          )}
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              onClick={retake}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              {t('recorder.retake', { defaultValue: 'Re-record' })}
            </button>
            <button
              type="button"
              onClick={() => void useRecording()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('recorder.use', { defaultValue: 'Use this recording' })}
            </button>
          </div>
        </div>
      )}

      {state === 'uploading' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-900">
              {t('recorder.uploading', { defaultValue: 'Uploading recording…' })}
            </p>
            <span className="text-sm font-medium text-blue-600">{progress}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}