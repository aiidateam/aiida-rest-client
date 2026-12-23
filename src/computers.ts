import type { AiidaHttpClient } from "./types";
import type { RequestOptions } from "./types/config";
import type {
  ComputerCollectionDocument,
  ComputerConfigurationDocument,
  ComputerConfigurationOptions,
  ComputerConfigureRequestOptions,
  ComputerCreateRequest,
  ComputerResourceDocument,
  ComputerTestDocument,
  ComputersClient,
} from "./types/computers";
import type { EntitySchemaOptions } from "./types/entities";
import type { NodeIdentifier, NodeListOptions } from "./types/nodes";
import type { JsonApiResourceDocument } from "./types/jsonapi";
import {
  collectionPath,
  includeQuery,
  resourcePath,
  schemaPath,
} from "./query";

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
}
