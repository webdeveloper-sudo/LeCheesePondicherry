import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock IntersectionObserver (needed for framer-motion)
// It must be a class/constructor function
class IntersectionObserverMock {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  takeRecords = vi.fn(() => []);
}

vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);

// Mock window.scrollTo
window.scrollTo = vi.fn();
// jsdom has no matchMedia, and react-slick's stand-in lacks addEventListener, which framer-motion needs
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
})) as typeof window.matchMedia;
