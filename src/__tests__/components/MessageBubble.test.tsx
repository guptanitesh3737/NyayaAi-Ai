import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import MessageBubble from '../../components/MessageBubble';

describe('MessageBubble', () => {
  it('renders user message content', () => {
    render(<MessageBubble role="user" content="What is the minimum wage?" />);
    expect(screen.getByText('What is the minimum wage?')).toBeInTheDocument();
  });

  it('renders ai message content', () => {
    render(<MessageBubble role="ai" content="The minimum wage is set by government." />);
    expect(screen.getByText('The minimum wage is set by government.')).toBeInTheDocument();
  });

  it('shows confidence indicator for ai messages with high confidence', () => {
    render(<MessageBubble role="ai" content="Answer" confidence="high" />);
    expect(screen.getByText('high')).toBeInTheDocument();
    expect(screen.getByText(/confidence/)).toBeInTheDocument();
  });

  it('does not show confidence for user messages', () => {
    render(<MessageBubble role="user" content="Question" confidence="high" />);
    expect(screen.queryByText('confidence')).not.toBeInTheDocument();
  });

  it('renders source cards when sources are provided for ai messages', () => {
    const sources = [
      { text: 'Section 34 of Labour Act', source: 'Labour Act 2017' },
      { text: 'Article 16', source: 'Constitution 2015' },
    ];
    render(<MessageBubble role="ai" content="Answer" sources={sources} />);
    expect(screen.getByText('sources')).toBeInTheDocument();
    expect(screen.getByText('Labour Act 2017')).toBeInTheDocument();
    expect(screen.getByText('Constitution 2015')).toBeInTheDocument();
  });

  it('does not render sources section when no sources provided', () => {
    render(<MessageBubble role="ai" content="Answer" />);
    expect(screen.queryByText('sources')).not.toBeInTheDocument();
  });

  it('renders disclaimer for ai messages', () => {
    render(<MessageBubble role="ai" content="Answer" />);
    expect(screen.getByText('disclaimer')).toBeInTheDocument();
  });

  it('does not render disclaimer for user messages', () => {
    render(<MessageBubble role="user" content="Question" />);
    expect(screen.queryByText('disclaimer')).not.toBeInTheDocument();
  });

  it('renders markdown content', () => {
    render(<MessageBubble role="ai" content="**bold text**" />);
    const bold = screen.getByText('bold text');
    expect(bold.tagName).toBe('STRONG');
  });
});
