import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Override the global mock for this file
const changeLanguageMock = vi.fn();
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      language: 'en',
      changeLanguage: changeLanguageMock,
    },
  }),
}));

import LanguageToggle from '../../components/LanguageToggle';

describe('LanguageToggle', () => {
  beforeEach(() => {
    changeLanguageMock.mockClear();
  });

  it('renders the toggle button with translated text', () => {
    render(<LanguageToggle />);
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('toggleLang')).toBeInTheDocument();
  });

  it('calls changeLanguage on click', async () => {
    const user = userEvent.setup();
    render(<LanguageToggle />);
    await user.click(screen.getByRole('button'));
    expect(changeLanguageMock).toHaveBeenCalledWith('ne');
  });

  it('renders as a button element', () => {
    render(<LanguageToggle />);
    const button = screen.getByRole('button');
    expect(button.tagName).toBe('BUTTON');
  });
});
