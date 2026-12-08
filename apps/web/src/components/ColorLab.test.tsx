import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ColorLab } from './ColorLab';

vi.mock('@project/client/color', () => ({
  colors: ['red', 'blue', 'green', 'yellow'],
  getColor: vi.fn(() => Promise.resolve({ color: 'blue', version: 0 })),
  getSettings: vi.fn(() => Promise.resolve({ responseDelayMs: 0 })),
  requestColor: vi.fn(),
  updateSettings: vi.fn(),
}));

describe('ColorLab', () => {
  afterEach(cleanup);

  it('shows the server-confirmed state separately from the requested color', () => {
    render(<ColorLab />);

    expect(screen.getByText('Last server-confirmed')).toBeDefined();
    expect(screen.getByText('Requested color')).toBeDefined();
  });
});
