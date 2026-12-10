import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CourseProgressBar } from './CourseProgressBar';

describe('CourseProgressBar', () => {
  it('renders the percent as a rounded number', () => {
    render(<CourseProgressBar percent={45.7} />);
    expect(screen.getByText('46%')).toBeInTheDocument();
  });

  it('renders 0% for zero progress', () => {
    render(<CourseProgressBar percent={0} />);
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('renders 100% for full progress', () => {
    render(<CourseProgressBar percent={100} />);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('clamps values over 100', () => {
    render(<CourseProgressBar percent={150} />);
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('clamps negative values to 0', () => {
    render(<CourseProgressBar percent={-20} />);
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('renders the "Progress" label', () => {
    render(<CourseProgressBar percent={50} />);
    expect(screen.getByText('Progress')).toBeInTheDocument();
  });
});