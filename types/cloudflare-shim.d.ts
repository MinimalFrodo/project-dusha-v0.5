/**
 * Local type bridge for the Cloudflare bindings injected by Sites/Wrangler.
 * Runtime values still come from the hosting environment; this file contains
 * no credentials and is not a browser polyfill.
 */
interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface D1Database {
  readonly __d1Brand?: "D1Database";
}

declare module "cloudflare:workers" {
  export const env: {
    DB?: D1Database;
    [binding: string]: unknown;
  };
}
