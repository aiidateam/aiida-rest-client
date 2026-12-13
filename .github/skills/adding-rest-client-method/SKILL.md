---
name: adding-rest-client-method
description: Use when adding or changing a typed aiida-rest-client method for an AiiDA REST API endpoint.
---

# Adding an aiida-rest-client method

1. Confirm the server endpoint and its JSON:API request/response contract.
   If the endpoint is new, coordinate the server change with its owning
   repository before finalizing client types.
2. Add the method to the existing resource module (`src/nodes.ts`,
   `src/processes.ts`, `src/plugins.ts`, etc.) and expose its types through the
   existing public exports when appropriate.
3. Reuse the configured `HttpClient`; do not add resource-level `fetch` calls.
   Preserve the common `RequestOptions` behavior for timeout, headers, and
   caller cancellation.
4. Distinguish JSON responses, JSON:API errors, and Blob downloads. A response
   body is single-use: successful Blob methods must not parse it as JSON first.
5. Add focused Vitest coverage for URL/method, request data, response parsing,
   failures, and cancellation where applicable. Update the README's endpoint
   list and examples for public methods.
6. Validate with npm and keep `package-lock.json` as the repository's lockfile:

   ```sh
   npm test
   npm run check
   npm run build
   ```
