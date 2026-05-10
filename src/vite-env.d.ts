/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly MOONSHOT_API_KEY?: string;
  readonly VITE_MOONSHOT_API_KEY?: string;
  readonly KIMI_MODEL?: string;
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
