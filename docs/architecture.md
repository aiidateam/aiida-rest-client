# Architecture

## Purpose

`aiida-rest-client` is the typed HTTP client used by browser and other
TypeScript applications to communicate with `aiida-restapi`. It does not own
application state or AiiDA server-side behavior.

## Request flow

```text
Application
    ↓
Resource client (`nodes`, `processes`, `computers`, ...)
    ↓
`HttpClient`
    ↓
Fetch / HTTP
    ↓
aiida-restapi JSON:API endpoints
```

## Components

| Component | Responsibility |
|---|---|
| `src/client.ts` | Client configuration and composition of resource methods |
| `src/http.ts` | Shared fetch transport, request options, timeout, abort, and Blob handling |
| `src/jsonapi.ts` | JSON:API error parsing and `JsonApiError` |
| `src/nodes.ts`, `processes.ts`, etc. | Typed resource-specific endpoint methods |
| `src/types/` | Shared client, request, response, and endpoint contracts |

Public runtime exports are exposed from the package root; TypeScript contracts
are available from the `aiida-rest-client/types` subpath.
Relative module specifiers use emitted `.js` paths so both runtime exports and
declarations resolve in native Node ESM as well as bundlers.

## Invariants

- Keep endpoint paths, query serialization, headers, and body parsing
  centralized in the client/HTTP layers.
- Server and profile discovery and environment metadata use the global API
  prefix; profile-dependent methods require a selected UUID and use its
  profile-scoped prefix.
- Convert failed JSON:API responses to `JsonApiError` while preserving status
  and error details.
- Treat response bodies as single-use. Successful download methods return a
  `Blob`; do not consume the body as JSON first.
- Keep timeout and caller cancellation behavior consistent across methods.
- Do not duplicate server-side filtering, provenance logic, or caching in this
  transport package.

## Development

Use npm and the committed `package-lock.json`. The package scripts are `test`,
`check`, `build`, and `prepare`; see the [README](../README.md) and
[project instructions](../AGENTS.md).
