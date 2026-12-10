import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StarRating } from './StarRating';

describe('StarRating — display (read-only)', () => {
  it('renders 5 stars', () => {
    render(<StarRating value={3} />);
    const stars = screen.getAllByText(/★|☆/);
    expect(stars).toHaveLength(5);
  });

  it('renders value + count when showValue + reviewCount provided', () => {
    render(<StarRating value={4.5} showValue reviewCount={12} />);
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
  });

  it('is read-only when onChange is not provided (no buttons)', () => {
    render(<StarRating value={3} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('StarRating — interactive', () => {
  it('renders 5 clickable buttons when onChange provided', () => {
    const onChange = vi.fn();
    render(<StarRating value={0} onChange={onChange} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);
  });

  it('calls onChange with the correct rating when a star is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StarRating value={0} onChange={onChange} />);

    // Click the 4th star
    const stars = screen.getAllByRole('button');
    await user.click(stars[3]);

    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('each button has a descriptive aria-label', () => {
    render(<StarRating value={0} onChange={vi.fn()} />);
    expect(screen.getByLabelText('1 star')).toBeInTheDocument();
    expect(screen.getByLabelText('5 stars')).toBeInTheDocument();
  });
});