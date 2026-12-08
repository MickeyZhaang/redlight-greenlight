import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TemplateCard } from './TemplateCard';

describe('TemplateCard', () => {
  afterEach(cleanup);

  it('shows the API state', () => {
    render(<TemplateCard apiStatus="ready" />);

    expect(screen.getByText('API ready')).toBeDefined();
  });
});
