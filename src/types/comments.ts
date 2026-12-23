import type { RequestOptions } from "./config.js";
import type { EntitySchemaOptions } from "./entities.js";
import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";
import type {
  CollectionQueryOptions,
  NodeIdentifier,
  NodeResourceDocument,
} from "./nodes.js";

export interface CommentAttributes extends Record<string, unknown> {
  pk?: number;
  uuid?: string;
  ctime?: string;
  mtime?: string;
  content?: string;
}

export type CommentResource = JsonApiResource<CommentAttributes>;
export type CommentResourceDocument = JsonApiResourceDocument<CommentResource>;
export type CommentCollectionDocument = JsonApiCollectionDocument<CommentResource>;

export interface CommentCreateRequest {
  node: NodeIdentifier;
  content: string;
}

export interface CommentUpdateRequest {
  content: string;
}

export interface CommentsClient {
  schema(
    options?: EntitySchemaOptions,
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>>;
  projections(requestOptions?: RequestOptions): Promise<string[]>;
  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<CommentCollectionDocument>;
  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<CommentResourceDocument>;
  node(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<NodeResourceDocument>;
  /** Create a comment owned by the profile's default user. */
  create(
    request: CommentCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<CommentResourceDocument>;
  update(
    identifier: NodeIdentifier,
    request: CommentUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<CommentResourceDocument>;
  delete(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<void>;
}
