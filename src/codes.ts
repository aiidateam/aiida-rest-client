import { resourcePath } from "./query.js";
import type { AiidaHttpClient } from "./types/index.js";
import type {
  CodeDuplicateRequest,
  CodesClient,
  InstalledCodeTestDocument,
} from "./types/codes.js";
import type { RequestOptions } from "./types/config.js";
import type { NodeIdentifier, NodeResourceDocument } from "./types/nodes.js";

export class CodesClientImpl implements CodesClient {
  constructor(private readonly http: AiidaHttpClient) {}

  exportSetup(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<Blob> {
    return this.http.requestBlob(
      `${resourcePath("codes", identifier)}/export`,
      { method: "GET" },
      requestOptions,
    );
  }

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

  duplicate(
    identifier: NodeIdentifier,
    request: CodeDuplicateRequest,
    requestOptions?: RequestOptions,
  ): Promise<NodeResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("codes", identifier)}/duplicate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  hide(identifier: NodeIdentifier, requestOptions?: RequestOptions): Promise<void> {
    return this.http.requestJson(
      `${resourcePath("codes", identifier)}/hide`,
      { method: "POST" },
      requestOptions,
    );
  }

  reveal(identifier: NodeIdentifier, requestOptions?: RequestOptions): Promise<void> {
    return this.http.requestJson(
      `${resourcePath("codes", identifier)}/reveal`,
      { method: "POST" },
      requestOptions,
    );
  }
}
