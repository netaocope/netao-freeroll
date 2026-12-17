declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: { q: unknown[]; (...args: unknown[]): void };
  }
}

export {};
