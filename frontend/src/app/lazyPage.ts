import { lazy, type ComponentType } from 'react';

/**
 * Lazy-loads a page module by named export.
 * Vite/Rollup splits each page into its own chunk automatically.
 *
 * Usage:
 *   const LoginPage = lazyPage(() => import('./LoginPage'), 'LoginPage');
 */
export function lazyPage<P = Record<string, never>>(
  factory: () => Promise<Record<string, ComponentType<P>>>,
  exportName: string,
) {
  return lazy(async () => {
    const mod = await factory();
    const component = mod[exportName];
    if (!component) {
      throw new Error(
        `lazyPage: export "${exportName}" not found. Did you rename the export?`,
      );
    }
    return { default: component };
  });
}