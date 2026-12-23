import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";

import type { RequestOptions } from "./config.js";
import type { CommentCollectionDocument } from "./comments.js";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type NodeIdentifier = string | number;

export interface NodeAttributes extends Record<string, unknown> {
  uuid?: string;
  label?: string;
  description?: string;
  node_type?: string;
  process_type?: string | null;
  ctime?: string;
  mtime?: string;
  attributes?: Record<string, unknown>;
}

export type NodeResource = JsonApiResource<NodeAttributes>;
export type NodeCollectionDocument = JsonApiCollectionDocument<NodeResource>;
export type NodeResourceDocument = JsonApiResourceDocument<NodeResource>;
export type NodeAttributesResource = JsonApiResource<Record<string, unknown>>;
export type NodeExtrasResource = JsonApiResource<Record<string, unknown>>;
export type NodeRelatedResource = JsonApiResource<Record<string, unknown>>;

export interface NodeLinkAttributes extends Record<string, unknown> {
  link_id: string;
  link_label: string;
  link_type: string;
}

export interface NodeLinkRelationship {
  data?: Pick<JsonApiResource, "id" | "type"> | null;
}

export type NodeLinkResource = JsonApiResource<NodeLinkAttributes> & {
  relationships?: {
    source?: NodeLinkRelationship;
    target?: NodeLinkRelationship;
  };
};

type BaseFilterOperator =
  | "eq"
  | "in"
  | "lt"
  | "le"
  | "gt"
  | "ge"
  | "like"
  | "ilike"
  | "contains"
  | "of_length"
  | "shorter"
  | "longer"
  | "has_key";

export type FilterOperator = BaseFilterOperator | `~${BaseFilterOperator}`;

export type FilterExpression = Partial<Record<FilterOperator, JsonValue>>;

export interface CollectionQueryOptions {
  filters?: Record<string, FilterExpression | JsonValue>;
  sort?: string | string[];
  page?: {
    limit?: number;
    offset?: number;
  };
  include?: string[];
}

export type NodeListOptions = CollectionQueryOptions;

export interface NodeSchemaOptions {
  nodeType?: string;
  which?: "read" | "write" | "constructor";
}

export interface NodeStatistics {
  total: number;
  types: Record<string, number>;
  ctime_by_day: Record<string, number>;
}

export interface NodeType {
  label: string;
  node_type: string;
  projections: string;
  node_schema: string;
}

export type NodeDownloadFormats = Record<string, string[]>;
export type NodeSchema = Record<string, unknown>;

export interface NodeRepoFileMetadata {
  type: "FILE";
  binary: boolean;
  size: number;
  hash: string;
  download: string;
}

export interface NodeRepoDirectoryMetadata {
  type: "DIRECTORY";
  objects: Record<string, NodeRepoMetadataEntry>;
}

export type NodeRepoMetadataEntry =
  | NodeRepoFileMetadata
  | NodeRepoDirectoryMetadata;
export type NodeRepoMetadata = Record<string, NodeRepoMetadataEntry>;
export type NodeRepoMetadataResource = JsonApiResource<NodeRepoMetadata>;

export interface NodeCreateRequest {
  node_type: string;
  label?: string;
  description?: string;
  /** Computer primary key for node types that require one, such as InstalledCode. */
  computer?: number;
  attributes: Record<string, JsonValue>;
}

export interface NodeUpdateRequest {
  label?: string;
  description?: string;
  extras?: Record<string, JsonValue>;
}

export interface NodeDeletionRules {
  create_forward?: boolean;
  call_calc_forward?: boolean;
  call_work_forward?: boolean;
}

export interface NodeDeletionPreviewRequest {
  traversal_rules?: NodeDeletionRules;
}

export interface NodeDeletionConfirmation extends NodeDeletionPreviewRequest {
  confirmed_uuids: string[];
}

export interface NodeDeletionEntry {
  uuid: string;
  pk: number;
  node_type: string;
  label: string;
}

export type NodeDeletionPreviewResource = JsonApiResource<{
  nodes: NodeDeletionEntry[];
}> & {
  type: "node-deletion-previews";
  attributes: { nodes: NodeDeletionEntry[] };
};
export type NodeDeletionPreviewDocument =
  JsonApiResourceDocument<NodeDeletionPreviewResource>;

export interface NodesClient {
  schema(
    options?: NodeSchemaOptions,
    requestOptions?: RequestOptions,
  ): Promise<NodeSchema>;
  projections(
    nodeType?: string,
    requestOptions?: RequestOptions,
  ): Promise<string[]>;
  statistics(
    user?: number,
    requestOptions?: RequestOptions,
  ): Promise<NodeStatistics>;
  downloadFormats(
    requestOptions?: RequestOptions,
  ): Promise<NodeDownloadFormats>;
  types(requestOptions?: RequestOptions): Promise<NodeType[]>;
  list(
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeResource>>;
  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>>;
  user(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeRelatedResource>>;
  computer(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeRelatedResource>>;
  groups(
    identifier: NodeIdentifier,
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeRelatedResource>>;
  comments(
    identifier: NodeIdentifier,
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<CommentCollectionDocument>;
  attributes(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeAttributesResource>>;
  extras(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeExtrasResource>>;
  links(
    identifier: NodeIdentifier,
    direction: "incoming" | "outgoing",
    options?: NodeListOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>>;
  repoMetadata(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeRepoMetadataResource>>;
  repoContents(
    identifier: NodeIdentifier,
    filename?: string,
    requestOptions?: RequestOptions,
  ): Promise<Blob>;
  download(
    identifier: NodeIdentifier,
    format: string,
    options?: Record<string, JsonValue>,
    requestOptions?: RequestOptions,
  ): Promise<Blob>;
  /** Preview the full deletion cascade without deleting nodes. */
  deletionPreview(
    identifier: NodeIdentifier,
    request?: NodeDeletionPreviewRequest,
    requestOptions?: RequestOptions,
  ): Promise<NodeDeletionPreviewDocument>;
  create(
    request: NodeCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>>;
  fileUpload(
    request: NodeCreateRequest,
    files: File[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>>;
  update(
    identifier: NodeIdentifier,
    request: NodeUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>>;
  /** Delete only if the server's current cascade matches the confirmed UUIDs. */
  delete(
    identifier: NodeIdentifier,
    confirmation: NodeDeletionConfirmation,
    requestOptions?: RequestOptions,
  ): Promise<void>;
}
