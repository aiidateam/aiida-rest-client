import type { AiidaHttpClient } from "./types";
import type { RequestOptions } from "./types/config";
import type {
  CalculationEntryPointsDocument,
  EntryPointsClient,
} from "./types/entry-points";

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
