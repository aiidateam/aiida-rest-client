import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";
import type { RequestOptions } from "./config.js";
import type { EntitySchemaOptions } from "./entities.js";
import type {
  CollectionQueryOptions,
  JsonValue,
  NodeIdentifier,
  NodeResource,
} from "./nodes.js";
import type { UserResource } from "./users.js";

export type GroupResource = JsonApiResource;
export type GroupCollectionDocument = JsonApiCollectionDocument<GroupResource>;
export type GroupResourceDocument = JsonApiResourceDocument<GroupResource>;

export interface GroupCreateRequest {
  label: string;
  description?: string;
  extras?: Record<string, JsonValue>;
}

export interface GroupUpdateRequest {
  label?: string;
  description?: string;
  extras?: Record<string, JsonValue>;
}

/** Select explicit nodes or every member of the group, but not both. */
export type GroupNodeSelection =
  | { nodes: NodeIdentifier[]; all_nodes?: false }
  | { all_nodes: true; nodes?: never };

export type GroupMoveNodesRequest = GroupNodeSelection & {
  target: NodeIdentifier;
};

export type GroupAddNodesDocument = GroupResourceDocument & {
  meta: { added: string[]; already_present: string[] };
};
export type GroupRemoveNodesDocument = GroupResourceDocument & {
  meta: { removed: string[]; absent: string[] };
};
export type GroupMoveNodesDocument = GroupResourceDocument & {
  meta: { moved: string[]; absent: string[]; already_present: string[] };
};

export interface GroupsClient {
  schema(
    options?: EntitySchemaOptions,
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>>;
  projections(requestOptions?: RequestOptions): Promise<string[]>;
  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<GroupCollectionDocument>;
  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument>;
  user(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<UserResource>>;
  nodes(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeResource>>;
  extras(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument>;
  addNodes(
    identifier: NodeIdentifier,
    nodes: NodeIdentifier[],
    requestOptions?: RequestOptions,
  ): Promise<GroupAddNodesDocument>;
  removeNodes(
    identifier: NodeIdentifier,
    selection: GroupNodeSelection,
    requestOptions?: RequestOptions,
  ): Promise<GroupRemoveNodesDocument>;
  moveNodes(
    identifier: NodeIdentifier,
    request: GroupMoveNodesRequest,
    requestOptions?: RequestOptions,
  ): Promise<GroupMoveNodesDocument>;
  /** Copy membership to a new or existing group, without copying extras. */
  copy(
    identifier: NodeIdentifier,
    label: string,
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument>;
  create(
    request: GroupCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument>;
  /** Merge supplied extras with existing extras. */
  update(
    identifier: NodeIdentifier,
    request: GroupUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<GroupResourceDocument>;
  /** Delete the group without deleting its nodes. */
  delete(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<void>;
}
