/// <reference types="vite/client" />
import type { MarsApi } from '@shared/types';

declare global {
  interface Window {
    marsApi: MarsApi;
  }
}

export {};
