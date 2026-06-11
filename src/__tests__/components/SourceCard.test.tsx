import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SourceCard from '../../components/SourceCard';

describe('SourceCard', () => {
  const defaultProps = {
    source: 'Labour Act 2017',
    text: 'Section 34: Every worker is entitled to a minimum wage.',
  };

  it('renders the source name', () => {
    render(<SourceCard {...defaultProps} />);
    expect(screen.getByText('Labour Act 2017')).toBeInTheDocument();
  });

  it('does not show text content initially', () => {
    render(<SourceCard {...defaultProps} />);
    expect(screen.queryByText(defaultProps.text)).not.toBeInTheDocument();
  });

  it('expands to show text on click', async () => {
    const user = userEvent.setup();
    render(<SourceCard {...defaultProps} />);
    await user.click(screen.getByRole('button'));
    expect(screen.getByText(defaultProps.text)).toBeInTheDocument();
  });

  it('collapses text on second click', async () => {
    const user = userEvent.setup();
    render(<SourceCard {...defaultProps} />);
    const button = screen.getByRole('button');
    await user.click(button);
    expect(screen.getByText(defaultProps.text)).toBeInTheDocument();
    await user.click(button);
    expect(screen.queryByText(defaultProps.text)).not.toBeInTheDocument();
  });

  it('renders different source and text props correctly', () => {
    render(<SourceCard source="Constitution 2015" text="Article 16" />);
    expect(screen.getByText('Constitution 2015')).toBeInTheDocument();
  });
});
