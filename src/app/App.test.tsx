import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '@/app/App';

describe('App', () => {
  it('opens on the sign-in page', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: '信件往來紀錄小工具' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '用 Google 登入' }),
    ).toBeInTheDocument();
  });
});
