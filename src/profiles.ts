import type { AiidaHttpClient, ProfilesClient, RequestOptions } from "./types/index.js";
import type { ProfileCollectionDocument } from "./types/profiles.js";

export class ProfilesClientImpl implements ProfilesClient {
  constructor(private readonly http: AiidaHttpClient) {}

  list(requestOptions?: RequestOptions): Promise<ProfileCollectionDocument> {
    return this.http.requestJson(
      "/profiles",
      { method: "GET" },
      requestOptions,
    );
  }
}
