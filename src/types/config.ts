export interface RequestOptions {
  /** Request timeout in milliseconds. */
  timeout?: number;
  /** Headers for this request, overriding client defaults. */
  headers?: Record<string, string>;
  /** Caller-controlled cancellation signal. */
  signal?: AbortSignal;
}

/** Request options provide defaults; a request-specific signal replaces the default. */
export interface ClientConfig extends RequestOptions {
  baseUrl: string;
  /** Versioned API prefix, excluding any profile scope. */
  apiPrefix?: string;
  /** Profile UUID required for profile-dependent operations. */
  profileUuid?: string;
}
