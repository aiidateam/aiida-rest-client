import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type {
  ComputerCollectionDocument,
  ComputerConfigurationDocument,
  ComputerConfigurationOptions,
  ComputerConfigureRequestOptions,
  ComputerCreateRequest,
  ComputerDuplicateRequest,
  ComputerResourceDocument,
  ComputerTestDocument,
  ComputerUpdateRequest,
  ComputersClient,
} from "./types/computers.js";
import type { EntitySchemaOptions } from "./types/entities.js";
import type { NodeIdentifier, NodeListOptions } from "./types/nodes.js";
import type { JsonApiResourceDocument } from "./types/jsonapi.js";
import {
  collectionPath,
  includeQuery,
  resourcePath,
  schemaPath,
} from "./query.js";

export class ComputersClientImpl implements ComputersClient {
  constructor(
    private readonly http: AiidaHttpClient,
    private readonly metadataHttp: AiidaHttpClient,
  ) {}

  schema(
    options: EntitySchemaOptions = {},
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.metadataHttp.requestJson(
      schemaPath("computers", options),
      { method: "GET" },
      requestOptions,
    );
  }

  projections(requestOptions?: RequestOptions): Promise<string[]> {
    return this.metadataHttp.requestJson(
      "/computers/projections",
      { method: "GET" },
      requestOptions,
    );
  }

  list(
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<ComputerCollectionDocument> {
    return this.http.requestJson(
      collectionPath("/computers", options),
      { method: "GET" },
      requestOptions,
    );
  }

  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  metadata(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}/metadata${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  exportSetup(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<Blob> {
    return this.http.requestBlob(
      `${resourcePath("computers", identifier)}/export/setup`,
      { method: "GET" },
      requestOptions,
    );
  }

  create(
    request: ComputerCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument> {
    return this.http.requestJson(
      "/computers",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  configuration(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<ComputerConfigurationDocument> {
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}/configuration`,
      { method: "GET" },
      requestOptions,
    );
  }

  configure(
    computerUuid: string,
    options: ComputerConfigurationOptions,
    requestOptions?: ComputerConfigureRequestOptions,
  ): Promise<ComputerConfigurationDocument> {
    const { expectedConfigured, ...httpOptions } = requestOptions ?? {};
    return this.http.requestJson(
      `${resourcePath("computers", computerUuid)}/configuration`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/vnd.api+json" },
        body: JSON.stringify({
          data: {
            type: "computer-configuration",
            id: computerUuid,
            attributes: options,
            ...(expectedConfigured === undefined
              ? {}
              : { meta: { expected_configured: expectedConfigured } }),
          },
        }),
      },
      httpOptions,
    );
  }

  test(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<ComputerTestDocument> {
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}/test`,
      { method: "POST" },
      requestOptions,
    );
  }

  enable(
    identifier: NodeIdentifier,
    user?: number,
    requestOptions?: RequestOptions,
  ): Promise<void> {
    const query = user === undefined ? "" : `?${new URLSearchParams({ user: String(user) })}`;
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}/enable${query}`,
      { method: "POST" },
      requestOptions,
    );
  }

  disable(
    identifier: NodeIdentifier,
    user?: number,
    requestOptions?: RequestOptions,
  ): Promise<void> {
    const query = user === undefined ? "" : `?${new URLSearchParams({ user: String(user) })}`;
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}/disable${query}`,
      { method: "POST" },
      requestOptions,
    );
  }

  duplicate(
    identifier: NodeIdentifier,
    request: ComputerDuplicateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("computers", identifier)}/duplicate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  update(
    identifier: NodeIdentifier,
    request: ComputerUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument> {
    return this.http.requestJson(
      resourcePath("computers", identifier),
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  delete(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<void> {
    return this.http.requestJson(
      resourcePath("computers", identifier),
      { method: "DELETE" },
      requestOptions,
    );
  }
}
