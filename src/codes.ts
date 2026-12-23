import { resourcePath } from "./query.js";
import type { AiidaHttpClient } from "./types/index.js";
import type { CodesClient, InstalledCodeTestDocument } from "./types/codes.js";
import type { RequestOptions } from "./types/config.js";
import type { NodeIdentifier } from "./types/nodes.js";

export class CodesClientImpl implements CodesClient {
  constructor(private readonly http: AiidaHttpClient) {}

  test(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<InstalledCodeTestDocument> {
    return this.http.requestJson(
      `${resourcePath("codes", identifier)}/test`,
      { method: "POST" },
      requestOptions,
    );
  }
}
