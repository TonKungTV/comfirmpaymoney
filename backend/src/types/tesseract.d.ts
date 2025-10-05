declare module 'tesseract.js' {
  export type Worker = {
    load: () => Promise<void>;
    loadLanguage: (lang: string) => Promise<void>;
    initialize: (lang: string) => Promise<void>;
    recognize: (image: string | Buffer | Uint8Array) => Promise<{ data: { text?: string } }>;
    terminate: () => Promise<void>;
  };

  export function createWorker(options?: { logger?: (message: unknown) => void }): Promise<Worker>;
}
