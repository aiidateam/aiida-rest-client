import { resourcePath } from "./query";
import type { AiidaHttpClient } from "./types";
import type { CodesClient, InstalledCodeTestDocument } from "./types/codes";
import type { RequestOptions } from "./types/config";
import type { NodeIdentifier } from "./types/nodes";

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
