// Stands in for "cross-fetch" (see resolveAlias in next.config.ts). Wrapped, not re-exported:
// calling the global fetch detached from globalThis throws "Illegal invocation" on Workers.
export default function nativeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, init);
}
