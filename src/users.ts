import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type { EntitySchemaOptions } from "./types/entities.js";
import type { NodeListOptions } from "./types/nodes.js";
import type {
  UserCollectionDocument,
  UserCreateRequest,
  UserResourceDocument,
  UsersClient,
} from "./types/users.js";
import {
  collectionPath,
  includeQuery,
  resourcePath,
  schemaPath,
} from "./query.js";

export class UsersClientImpl implements UsersClient {
  constructor(
    private readonly http: AiidaHttpClient,
    private readonly metadataHttp: AiidaHttpClient,
  ) {}

  schema(
    options: EntitySchemaOptions = {},
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.metadataHttp.requestJson(
      schemaPath("users", options),
      { method: "GET" },
      requestOptions,
    );
  }

  projections(requestOptions?: RequestOptions): Promise<string[]> {
    return this.metadataHttp.requestJson(
      "/users/projections",
      { method: "GET" },
      requestOptions,
    );
  }

  default(requestOptions?: RequestOptions): Promise<UserResourceDocument> {
    return this.http.requestJson(
      "/users/default",
      { method: "GET" },
      requestOptions,
    );
  }

  list(
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<UserCollectionDocument> {
    return this.http.requestJson(
      collectionPath("/users", options),
      { method: "GET" },
      requestOptions,
    );
  }

  get(
    identifier: number,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<UserResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("users", identifier)}${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  create(
    request: UserCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<UserResourceDocument> {
    return this.http.requestJson(
      "/users",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }
}
