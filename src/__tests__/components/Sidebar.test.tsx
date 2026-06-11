import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from '../../components/Sidebar';

describe('Sidebar', () => {
  const defaultProps = {
    activeCategory: 'labour',
    setActiveCategory: vi.fn(),
    isOpen: true,
  };

  it('renders all 10 category buttons', () => {
    render(<Sidebar {...defaultProps} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBe(10);
  });

  it('renders the Nyaya AI brand title', () => {
    render(<Sidebar {...defaultProps} />);
    expect(screen.getByText('Nyaya AI')).toBeInTheDocument();
  });

  it('renders category labels using translation keys', () => {
    render(<Sidebar {...defaultProps} />);
    expect(screen.getByText('categories.labour')).toBeInTheDocument();
    expect(screen.getByText('categories.property')).toBeInTheDocument();
    expect(screen.getByText('categories.criminal')).toBeInTheDocument();
    expect(screen.getByText('categories.consumer')).toBeInTheDocument();
    expect(screen.getByText('categories.women')).toBeInTheDocument();
    expect(screen.getByText('categories.constitution')).toBeInTheDocument();
    expect(screen.getByText('categories.government')).toBeInTheDocument();
    expect(screen.getByText('categories.family')).toBeInTheDocument();
    expect(screen.getByText('categories.business')).toBeInTheDocument();
    expect(screen.getByText('categories.tax')).toBeInTheDocument();
  });

  it('calls setActiveCategory when a category is clicked', async () => {
    const setActiveCategory = vi.fn();
    const user = userEvent.setup();
    render(<Sidebar {...defaultProps} setActiveCategory={setActiveCategory} />);
    await user.click(screen.getByText('categories.property'));
    expect(setActiveCategory).toHaveBeenCalledWith('property');
  });

  it('applies hidden class when isOpen is false', () => {
    const { container } = render(<Sidebar {...defaultProps} isOpen={false} />);
    const aside = container.querySelector('aside');
    expect(aside?.className).toContain('-translate-x-full');
  });

  it('does not have hidden class when isOpen is true', () => {
    const { container } = render(<Sidebar {...defaultProps} isOpen={true} />);
    const aside = container.querySelector('aside');
    expect(aside?.className).not.toContain('-translate-x-full');
  });

  it('renders the History section', () => {
    render(<Sidebar {...defaultProps} />);
    expect(screen.getByText('History')).toBeInTheDocument();
  });
});
