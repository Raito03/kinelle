/// <reference types="vite/client" />

/** "version" from package.json, injected at build time */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** owner/name of the GitHub repository whose releases the update check reads */
  readonly VITE_GITHUB_REPO?: string;
}
