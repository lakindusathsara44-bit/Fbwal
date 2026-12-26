import { createAuthClient } from "better-auth/client";

// Set VITE_AUTH_BASE_URL to the deployed Express API origin when the backend
// is hosted separately from the static GitHub Pages frontend.
export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_AUTH_BASE_URL || window.location.origin,
  fetchOptions: { credentials: "include" }
});
