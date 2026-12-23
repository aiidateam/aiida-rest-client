import type {
  QueryBuilderClient,
  QueryBuilderRequest,
  QueryBuilderResponse,
} from "./types/querybuilder.js";
import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";

export class QueryBuilderClientImpl implements QueryBuilderClient {
  constructor(private readonly http: AiidaHttpClient) {}

  execute(
    query: QueryBuilderRequest,
    options: { full?: boolean } = {},
    requestOptions?: RequestOptions,
  ): Promise<QueryBuilderResponse> {
    const params = new URLSearchParams();
    if (options.full !== undefined) params.set("full", String(options.full));
    const queryString = params.toString();
    return this.http.requestJson(
      `/querybuilder${queryString ? `?${queryString}` : ""}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      },
      requestOptions,
    );
  }
}
