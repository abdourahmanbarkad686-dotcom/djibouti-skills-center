import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { CourseCard } from './CourseCard';
import { renderWithProviders } from '../../../test/utils';
import type { CourseListItem } from '../../../types';

function buildCourse(overrides: Partial<CourseListItem> = {}): CourseListItem {
  return {
    id: 'course-1',
    slug: 'react-basics',
    title: 'React Basics',
    description: 'Learn React from scratch.',
    thumbnailUrl: null,
    level: 'BEGINNER',
    language: 'en',
    publishedAt: '2026-01-01T00:00:00.000Z',
    category: { id: 'cat-1', name: 'Web Development', slug: 'web-development' },
    instructor: { id: 'teacher-1', fullName: 'Ahmed Omar', avatarUrl: null },
    enrollmentCount: 42,
    moduleCount: 3,
    averageRating: 0,
    reviewCount: 0,
    ...overrides,
  };
}

describe('CourseCard', () => {
  it('renders the title, category, level, and instructor', () => {
    renderWithProviders(<CourseCard course={buildCourse()} />);
    expect(screen.getByText('React Basics')).toBeInTheDocument();
    expect(screen.getByText('Web Development')).toBeInTheDocument();
    expect(screen.getByText('Beginner')).toBeInTheDocument();
    expect(screen.getByText('Ahmed Omar')).toBeInTheDocument();
  });

  it('links to the course detail page', () => {
    renderWithProviders(<CourseCard course={buildCourse()} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/courses/react-basics');
  });

  it('shows the rating badge when there are reviews', () => {
    renderWithProviders(
      <CourseCard course={buildCourse({ averageRating: 4.5, reviewCount: 12 })} />,
    );
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
  });

  it('hides the rating badge when there are no reviews', () => {
    renderWithProviders(
      <CourseCard course={buildCourse({ averageRating: 0, reviewCount: 0 })} />,
    );
    expect(screen.queryByText('0.0')).not.toBeInTheDocument();
  });

  it('shows the enrollment count', () => {
    renderWithProviders(<CourseCard course={buildCourse()} />);
    // i18n returns "{{count}} enrolled" which becomes "42 enrolled"
    expect(screen.getByText(/42/)).toBeInTheDocument();
  });

  it('shows "No preview" when no thumbnail exists', () => {
    renderWithProviders(<CourseCard course={buildCourse()} />);
    expect(screen.getByText(/preview/i)).toBeInTheDocument();
  });
});