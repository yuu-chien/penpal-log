import { vi } from 'vitest';

// Pretend the screen is `width` px wide, so useMediaQuery sees that width.
// jsdom always reports 1024px, which would put every test in the tablet layout.
// setup.ts sets a phone width before each test and undoes it after.
export function setScreenWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matchesWidth(query, width),
    media: query,
    onchange: null,
    // The width never changes during a test, so listeners have nothing to do
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

// Handles the queries MUI's breakpoints produce, e.g. "(min-width:600px)"
// for up('sm') and "(max-width:599.95px)" for down('sm')
function matchesWidth(query: string, width: number) {
  const min = /min-width:\s*([\d.]+)px/.exec(query);
  const max = /max-width:\s*([\d.]+)px/.exec(query);
  return (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]));
}
