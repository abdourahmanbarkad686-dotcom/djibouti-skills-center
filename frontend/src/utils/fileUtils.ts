export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function getYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

export function isYouTubeUrl(url: string): boolean {
  return getYouTubeId(url) !== null;
}

// ----------------------------------------------------------------------------
// resolveMediaUrl — normalize stored media URLs to the current API origin.
//
// Handles three cases:
//   1. Legacy dev URLs  (http://localhost:4000/uploads/...) → rewrites host
//   2. Relative paths   (/uploads/...)                      → prefixes origin
//   3. Everything else  (YouTube, external CDN, etc.)       → passthrough
//
// Needed because uploads.service.ts stores an absolute URL built from the
// request host. Files uploaded during development point at localhost — after
// deploy those must resolve to the production API host.
// ----------------------------------------------------------------------------

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1'
).replace(/\/api\/v1\/?$/, '');

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('http://localhost:4000/')) {
    return API_ORIGIN + url.slice('http://localhost:4000'.length);
  }
  if (url.startsWith('http://127.0.0.1:4000/')) {
    return API_ORIGIN + url.slice('http://127.0.0.1:4000'.length);
  }
  if (url.startsWith('/uploads/')) {
    return API_ORIGIN + url;
  }
  return url;
}