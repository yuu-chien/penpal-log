import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '@/app/App';

describe('App', () => {
  it('opens on the sign-in page', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: '記錄和筆友往來的信件' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '用 Google 登入' }),
    ).toBeInTheDocument();
  });
});
