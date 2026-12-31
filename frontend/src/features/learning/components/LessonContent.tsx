import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LearningLesson } from '../../../types';
import { getYouTubeId, resolveMediaUrl } from '../../../utils/fileUtils';

interface LessonContentProps {
  lesson: LearningLesson;
  onVideoEnded?: () => void;
}

export function LessonContent({ lesson, onVideoEnded }: LessonContentProps) {
  if (lesson.type === 'VIDEO') {
    return <VideoView lesson={lesson} onEnded={onVideoEnded} />;
  }
  if (lesson.type === 'TEXT') {
    return <TextView lesson={lesson} />;
  }
  return <PdfView lesson={lesson} />;
}

function VideoView({
  lesson,
  onEnded,
}: {
  lesson: LearningLesson;
  onEnded?: () => void;
}) {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);

  if (!lesson.contentUrl) {
    return <EmptyContent message={t('learning.noVideo') as string} />;
  }

  const youtubeId = getYouTubeId(lesson.contentUrl);
  if (youtubeId) {
    return (
      <div className="bg-black rounded-2xl overflow-hidden">
        <div className="aspect-video">
          <iframe
            key={lesson.id}
            title={lesson.title}
            src={`https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    );
  }

  const resolvedUrl = resolveMediaUrl(lesson.contentUrl);

  if (hasError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h3 className="text-sm font-semibold text-red-900">
          {t('learning.videoError')}
        </h3>
        <p className="mt-1 text-sm text-red-700">{t('learning.videoErrorDesc')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => setHasError(false)}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            {t('common.tryAgain')}
          </button>
          <a
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            {t('learning.openInNewTab')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black rounded-2xl overflow-hidden">
      <video
        key={lesson.id}
        controls
        controlsList="nodownload"
        preload="metadata"
        className="w-full aspect-video"
        src={resolvedUrl}
        onEnded={onEnded}
        onError={() => setHasError(true)}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}

function TextView({ lesson }: { lesson: LearningLesson }) {
  if (!lesson.contentText || lesson.contentText.trim().length === 0) {
    return <EmptyContent message="This lesson has no text content yet." />;
  }

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
      <div className="text-sm md:text-base text-gray-800 leading-relaxed">
        <div style={{ whiteSpace: 'pre-wrap' }}>{lesson.contentText}</div>
      </div>
    </article>
  );
}

function PdfView({ lesson }: { lesson: LearningLesson }) {
  const { t } = useTranslation();

  if (!lesson.contentUrl) {
    return <EmptyContent message={t('learning.noPdf') as string} />;
  }

  const resolvedUrl = resolveMediaUrl(lesson.contentUrl);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg" aria-hidden="true">📕</span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{lesson.title}</p>
            <p className="text-xs text-gray-500">{t('learning.pdfDocument')}</p>
          </div>
        </div>
        <a
          href={resolvedUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          {t('learning.openPdf')}
        </a>
      </div>
      <iframe
        title={lesson.title}
        src={resolvedUrl}
        className="w-full bg-gray-100"
        style={{ height: '70vh', border: 0 }}
      />
    </div>
  );
}

function EmptyContent({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
      <p className="text-sm text-gray-500">{message}</p>
    </div>
  );
}