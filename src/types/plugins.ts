import type { RequestOptions } from "./config.js";

export type PluginQueryValue = string | number | boolean;

export interface PluginsClient {
  get<TResponse>(
    pluginName: string,
    endpointPath: string,
    query?: Record<string, PluginQueryValue>,
    requestOptions?: RequestOptions,
  ): Promise<TResponse>;
  post<TRequest, TResponse>(
    pluginName: string,
    endpointPath: string,
    request: TRequest,
    requestOptions?: RequestOptions,
  ): Promise<TResponse>;
}
