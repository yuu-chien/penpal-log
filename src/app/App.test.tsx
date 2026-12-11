import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '@/app/App';

describe('App', () => {
  it('opens on the home page', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: '首頁' })).toBeInTheDocument();
  });
});
