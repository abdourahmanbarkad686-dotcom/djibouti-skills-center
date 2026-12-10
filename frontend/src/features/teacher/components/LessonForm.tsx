import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LessonType, TeacherLesson } from '../../../types';
import { FileUploader } from '../../../components/FileUploader';
import { VideoRecorder } from '../../../components/VideoRecorder';
import { isYouTubeUrl } from '../../../utils/fileUtils';

export interface LessonFormValues {
  type: LessonType;
  title: string;
  contentUrl: string;
  contentText: string;
  durationSeconds: number | '';
  isPreview: boolean;
}

const EMPTY: LessonFormValues = {
  type: 'VIDEO',
  title: '',
  contentUrl: '',
  contentText: '',
  durationSeconds: '',
  isPreview: false,
};

type VideoTab = 'upload' | 'record' | 'url';
type FileTab = 'upload' | 'url';

interface LessonFormProps {
  initialValues?: TeacherLesson;
  onSubmit: (values: LessonFormValues) => Promise<void>;
  onCancel: () => void;
}

export function LessonForm({ initialValues, onSubmit, onCancel }: LessonFormProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<LessonFormValues>(
    initialValues
      ? {
          type: initialValues.type,
          title: initialValues.title,
          contentUrl: initialValues.contentUrl ?? '',
          contentText: initialValues.contentText ?? '',
          durationSeconds: initialValues.durationSeconds ?? '',
          isPreview: initialValues.isPreview,
        }
      : EMPTY,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Figure out which tab to show first
  const initialTab: VideoTab =
    initialValues?.contentUrl && isYouTubeUrl(initialValues.contentUrl)
      ? 'url'
      : 'upload';
  const [videoTab, setVideoTab] = useState<VideoTab>(initialTab);
  const [fileTab, setFileTab] = useState<FileTab>(initialTab === 'url' ? 'url' : 'upload');

  function update<K extends keyof LessonFormValues>(key: K, v: LessonFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (values.title.trim().length < 3) {
      setError(t('upload.titleRequired') as string);
      return;
    }
    if (
      (values.type === 'VIDEO' || values.type === 'PDF') &&
      !values.contentUrl.trim()
    ) {
      setError(t('upload.contentRequired') as string);
      return;
    }
    if (values.type === 'TEXT' && values.contentText.trim().length < 10) {
      setError(t('upload.textRequired') as string);
      return;
    }

    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save lesson');
    } finally {
      setBusy(false);
    }
  }

  const showYouTubeHint =
    values.contentUrl.trim() !== '' && isYouTubeUrl(values.contentUrl);

  const tabClass = (active: boolean) =>
    `flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
      active
        ? 'bg-white text-blue-700 shadow-sm'
        : 'text-gray-600 hover:text-gray-900'
    }`;

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-gray-200 bg-gray-50 p-4 space-y-3"
    >
      {error && (
        <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700">
            {t('upload.type')}
          </label>
          <select
            value={values.type}
            onChange={(e) => update('type', e.target.value as LessonType)}
            disabled={!!initialValues}
            className="mt-1 block w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm disabled:bg-gray-100"
          >
            <option value="VIDEO">Video</option>
            <option value="TEXT">Text</option>
            <option value="PDF">PDF</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700">
            {t('upload.title')}
          </label>
          <input
            type="text"
            value={values.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder={t('upload.titlePlaceholder') as string}
            className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>
      </div>

      {values.type === 'TEXT' ? (
        <div>
          <label className="block text-xs font-medium text-gray-700">
            {t('upload.content')}
          </label>
          <textarea
            rows={4}
            value={values.contentText}
            onChange={(e) => update('contentText', e.target.value)}
            placeholder={t('upload.textPlaceholder') as string}
            className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>
      ) : values.type === 'VIDEO' ? (
        // ---------- VIDEO: three tabs ----------
        <div>
          <div className="inline-flex w-full rounded-lg bg-gray-200 p-1 mb-3">
            <button
              type="button"
              onClick={() => setVideoTab('upload')}
              className={tabClass(videoTab === 'upload')}
            >
              📁 {t('upload.tabUpload', { defaultValue: 'Upload' })}
            </button>
            <button
              type="button"
              onClick={() => setVideoTab('record')}
              className={tabClass(videoTab === 'record')}
            >
              🎥 {t('upload.tabRecord', { defaultValue: 'Record' })}
            </button>
            <button
              type="button"
              onClick={() => setVideoTab('url')}
              className={tabClass(videoTab === 'url')}
            >
              🔗 {t('upload.tabUrl', { defaultValue: 'URL' })}
            </button>
          </div>

          {videoTab === 'upload' && (
            <FileUploader
              purpose="VIDEO"
              value={values.contentUrl || null}
              onChange={(url) => update('contentUrl', url ?? '')}
            />
          )}

          {videoTab === 'record' && (
            <VideoRecorder
              value={values.contentUrl || null}
              onChange={(url) => update('contentUrl', url ?? '')}
            />
          )}

          {videoTab === 'url' && (
            <div>
              <input
                type="url"
                value={values.contentUrl}
                onChange={(e) => update('contentUrl', e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="block w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
              />
              {showYouTubeHint && (
                <p className="mt-1 text-xs text-green-700">
                  ✓ {t('upload.youtubeDetected')}
                </p>
              )}
              {!showYouTubeHint && values.contentUrl.trim() && (
                <p className="mt-1 text-xs text-gray-500">
                  {t('upload.externalUrl')}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        // ---------- PDF: two tabs ----------
        <div>
          <div className="inline-flex w-full rounded-lg bg-gray-200 p-1 mb-3">
            <button
              type="button"
              onClick={() => setFileTab('upload')}
              className={tabClass(fileTab === 'upload')}
            >
              📁 {t('upload.tabUpload', { defaultValue: 'Upload' })}
            </button>
            <button
              type="button"
              onClick={() => setFileTab('url')}
              className={tabClass(fileTab === 'url')}
            >
              🔗 {t('upload.tabUrl', { defaultValue: 'URL' })}
            </button>
          </div>

          {fileTab === 'upload' && (
            <FileUploader
              purpose="PDF"
              value={values.contentUrl || null}
              onChange={(url) => update('contentUrl', url ?? '')}
            />
          )}

          {fileTab === 'url' && (
            <div>
              <input
                type="url"
                value={values.contentUrl}
                onChange={(e) => update('contentUrl', e.target.value)}
                placeholder="https://example.com/document.pdf"
                className="block w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
              />
              <p className="mt-1 text-xs text-gray-500">
                {t('upload.externalUrl')}
              </p>
            </div>
          )}
        </div>
      )}

      {values.type === 'VIDEO' && (
        <div>
          <label className="block text-xs font-medium text-gray-700">
            {t('upload.duration')}
          </label>
          <input
            type="number"
            min={1}
            value={values.durationSeconds}
            onChange={(e) =>
              update('durationSeconds', e.target.value ? Number(e.target.value) : '')
            }
            placeholder="e.g. 480"
            className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>
      )}

      <label className="flex items-center gap-2 text-xs text-gray-700">
        <input
          type="checkbox"
          checked={values.isPreview}
          onChange={(e) => update('isPreview', e.target.checked)}
          className="rounded"
        />
        {t('upload.freePreview')}
      </label>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          {t('common.cancel')}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy
            ? t('common.loading')
            : initialValues
              ? t('common.save')
              : t('upload.addLesson')}
        </button>
      </div>
    </form>
  );
}