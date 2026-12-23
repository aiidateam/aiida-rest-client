import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type { EntitySchemaOptions } from "./types/entities.js";
import type {
  GroupCollectionDocument,
  GroupAddNodesDocument,
  GroupCreateRequest,
  GroupMoveNodesDocument,
  GroupMoveNodesRequest,
  GroupNodeSelection,
  GroupRemoveNodesDocument,
  GroupResourceDocument,
  GroupUpdateRequest,
  GroupsClient,
} from "./types/groups.js";
import type { UserResource } from "./types/users.js";
import type { JsonApiResourceDocument } from "./types/jsonapi.js";
import type {
  NodeCollectionDocument,
  NodeIdentifier,
  NodeListOptions,
} from "./types/nodes.js";
import {
  collectionPath,
  includeQuery,
  resourcePath,
  schemaPath,
} from "./query.js";

export class GroupsClientImpl implements GroupsClient {
  constructor(
    private readonly http: AiidaHttpClient,
    private readonly metadataHttp: AiidaHttpClient,
  ) {}

  schema(
    options: EntitySchemaOptions = {},
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.metadataHttp.requestJson(
      schemaPath("groups", options),
      { method: "GET" },
      requestOptions,
    );
  }

  projections(requestOptions?: RequestOptions): Promise<string[]> {
    return this.metadataHttp.requestJson(
      "/groups/projections",
      { method: "GET" },
      requestOptions,
    );
  }

  list(
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<GroupCollectionDocument> {
    return this.http.requestJson(
      collectionPath("/groups", options),
      { method: "GET" },
      requestOptions,
    );
  }

  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  user(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<UserResource>> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}/user`,
      { method: "GET" },
      requestOptions,
    );
  }

  nodes(
    identifier: NodeIdentifier,
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<NodeCollectionDocument> {
    return this.http.requestJson(
      collectionPath(`${resourcePath("groups", identifier)}/nodes`, options),
      { method: "GET" },
      requestOptions,
    );
  }

  extras(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}/extras${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  addNodes(
    identifier: NodeIdentifier,
    nodes: NodeIdentifier[],
    requestOptions?: RequestOptions,
  ): Promise<GroupAddNodesDocument> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}/nodes/add`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes }),
      },
      requestOptions,
    );
  }

  removeNodes(
    identifier: NodeIdentifier,
    selection: GroupNodeSelection,
    requestOptions?: RequestOptions,
  ): Promise<GroupRemoveNodesDocument> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}/nodes/remove`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selection),
      },
      requestOptions,
    );
  }

  moveNodes(
    identifier: NodeIdentifier,
    request: GroupMoveNodesRequest,
    requestOptions?: RequestOptions,
  ): Promise<GroupMoveNodesDocument> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}/nodes/move`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  copy(
    identifier: NodeIdentifier,
    label: string,
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("groups", identifier)}/copy`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label }),
      },
      requestOptions,
    );
  }

  create(
    request: GroupCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument> {
    return this.http.requestJson(
      "/groups",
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
    request: GroupUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument> {
    return this.http.requestJson(
      resourcePath("groups", identifier),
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
      resourcePath("groups", identifier),
      { method: "DELETE" },
      requestOptions,
    );
  }
}
