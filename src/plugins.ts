import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type {
  PluginQueryValue,
  PluginsClient,
} from "./types/plugins.js";

const PLUGIN_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;

function pluginPath(pluginName: string, endpointPath: string): string {
  if (!PLUGIN_NAME_PATTERN.test(pluginName)) {
    throw new Error(
      "Plugin names may contain only letters, numbers, underscores, and hyphens.",
    );
  }
  const segments = endpointPath.split("/");
  if (
    segments.length === 0 ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new Error("Plugin endpoint paths must be non-empty relative paths.");
  }
  return `/plugins/${pluginName}/${segments.map(encodeURIComponent).join("/")}`;
}

function queryString(query?: Record<string, PluginQueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

export class PluginsClientImpl implements PluginsClient {
  constructor(private readonly http: AiidaHttpClient) {}

  get<TResponse>(
    pluginName: string,
    endpointPath: string,
    query?: Record<string, PluginQueryValue>,
    requestOptions?: RequestOptions,
  ): Promise<TResponse> {
    return this.http.requestJson(
      `${pluginPath(pluginName, endpointPath)}${queryString(query)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  post<TRequest, TResponse>(
    pluginName: string,
    endpointPath: string,
    request: TRequest,
    requestOptions?: RequestOptions,
  ): Promise<TResponse> {
    const requestHeaders = { ...requestOptions?.headers };
    const contentType =
      new Headers(requestHeaders).get("content-type") ?? "application/json";
    for (const name of Object.keys(requestHeaders)) {
      if (name.toLowerCase() === "content-type") delete requestHeaders[name];
    }
    return this.http.requestJson(
      pluginPath(pluginName, endpointPath),
      {
        method: "POST",
        headers: { "Content-Type": contentType },
        body: JSON.stringify(request),
      },
      requestOptions && {
        ...requestOptions,
        headers: requestHeaders,
      },
    );
  }
}
