import { vi } from 'vitest';

// jsdom always reports 1024px, which would put every test in the tablet layout
export function setScreenWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matchesWidth(query, width),
    media: query,
    onchange: null,
    // The width never changes during a test
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

// Only the queries MUI's breakpoints produce, e.g. "(max-width:599.95px)"
function matchesWidth(query: string, width: number) {
  const min = /min-width:\s*([\d.]+)px/.exec(query);
  const max = /max-width:\s*([\d.]+)px/.exec(query);
  return (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]));
}
