# Project instructions

## Purpose and stack

`aiida-rest-client` is a typed TypeScript client for the AiiDA REST API. It is
an ESM package built with TypeScript and tested with Vitest. Use npm and the
tracked `package-lock.json`; do not introduce a second package-manager lockfile.

## Architecture

- Read [docs/architecture.md](docs/architecture.md) for module responsibilities
  and client invariants.
- `src/client.ts` composes the public resource clients.
- Resource modules in `src/` implement endpoint methods and map to the
  corresponding AiiDA REST API routes.
- `src/http.ts` owns fetch, headers, timeout, cancellation, JSON, and Blob
  handling. Do not duplicate HTTP behavior in individual resource modules.
- `src/jsonapi.ts` and `src/types/` define shared error and public type
  contracts.
- The package exposes runtime methods from its root and public types from the
  `aiida-rest-client/types` export.

## Client contracts

- Preserve the server's JSON:API request and response contracts.
- Endpoint methods should accept typed arguments and optional `RequestOptions`
  where applicable; propagate caller cancellation and timeout errors.
- Keep successful Blob responses as Blobs, even when the content type is JSON.
  A response body is single-use: parse a JSON error body only on failed
  responses before constructing the `Blob`.
- This package is transport and endpoint access only. Do not add application
  state, query caching, or React dependencies here.
- Update the README and focused tests when adding or changing public endpoint
  methods.

## Development and validation

Run commands from the package root:

```sh
npm ci
npm test
npm run check
npm run build
```

`npm run prepare` runs tests, TypeScript checking, and the build. Keep the
committed npm lockfile synchronized with dependency changes.
