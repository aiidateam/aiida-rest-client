import type { AiidaHttpClient } from "./types";
import type { RequestOptions } from "./types/config";
import type {
  PluginQueryValue,
  PluginsClient,
} from "./types/plugins";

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
    return this.http.requestJson(
      pluginPath(pluginName, endpointPath),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }
}
