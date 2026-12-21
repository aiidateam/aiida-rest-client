import type { RequestOptions } from "./config";
import type { JsonApiCollectionDocument, JsonApiResource } from "./jsonapi";

export type CalculationEntryPointsDocument = JsonApiCollectionDocument<
  JsonApiResource<{ name: string }>
>;

export interface EntryPointsClient {
  /** List registered calculation plugin names without loading them. */
  calculations(requestOptions?: RequestOptions): Promise<CalculationEntryPointsDocument>;
}
