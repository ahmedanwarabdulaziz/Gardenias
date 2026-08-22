// Vitest runs in plain Node, not inside Next.js's server-component boundary,
// so the real `server-only` package's import-time throw would block every
// test that transitively imports a server-only module. This stub replaces it.
export {};
