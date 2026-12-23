import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type {
  CalculationEntryPointsDocument,
  EntryPointsClient,
} from "./types/entry-points.js";

export class EntryPointsClientImpl implements EntryPointsClient {
  constructor(private readonly http: AiidaHttpClient) {}

  calculations(
    requestOptions?: RequestOptions,
  ): Promise<CalculationEntryPointsDocument> {
    return this.http.requestJson(
      "/entry-points/calculations",
      { method: "GET" },
      requestOptions,
    );
  }
}
