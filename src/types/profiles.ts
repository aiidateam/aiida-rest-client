import type { RequestOptions } from "./config.js";
import type { JsonApiCollectionDocument, JsonApiResource } from "./jsonapi.js";

export interface ProfileResource extends JsonApiResource<{ name: string }> {
  type: "profiles";
  attributes: { name: string };
}

export type ProfileCollectionDocument =
  JsonApiCollectionDocument<ProfileResource>;

export interface ProfilesClient {
  /** List profiles available from the API. */
  list(requestOptions?: RequestOptions): Promise<ProfileCollectionDocument>;
}
