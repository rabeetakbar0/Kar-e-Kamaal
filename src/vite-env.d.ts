/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DRIVE_TITLE?: string;
  readonly VITE_DRIVE_SUBTITLE?: string;
  readonly VITE_COLLECTION_SPOTS?: string;
  readonly [key: string]: string | boolean | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
