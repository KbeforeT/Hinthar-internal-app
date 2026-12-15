/**
 * Typed client-side BFF fetch wrapper (replaces window.fetch monkey-patching).
 * Emits a single-shot `hinthar:unauthorized` event on 401 responses.
 */
let unauthorizedDispatched = false;

export function resetUnauthorizedFlag(): void {
  unauthorizedDispatched = false;
}

export async function apiFetch(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  const res = await fetch(input, init);
  if (
    typeof window !== "undefined" &&
    res.status === 401 &&
    !input.startsWith("/api/auth/login") &&
    !input.startsWith("/api/auth/me")
  ) {
    if (!unauthorizedDispatched) {
      unauthorizedDispatched = true;
      window.dispatchEvent(new CustomEvent("hinthar:unauthorized"));
    }
  }
  return res;
}
