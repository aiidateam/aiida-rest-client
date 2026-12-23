import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type { EntitySchemaOptions } from "./types/entities.js";
import type {
  CommentCollectionDocument,
  CommentCreateRequest,
  CommentResourceDocument,
  CommentUpdateRequest,
  CommentsClient,
} from "./types/comments.js";
import type {
  CollectionQueryOptions,
  NodeIdentifier,
  NodeResourceDocument,
} from "./types/nodes.js";
import { collectionPath, includeQuery, resourcePath, schemaPath } from "./query.js";

export class CommentsClientImpl implements CommentsClient {
  constructor(
    private readonly http: AiidaHttpClient,
    private readonly metadataHttp: AiidaHttpClient,
  ) {}

  schema(
    options: EntitySchemaOptions = {},
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.metadataHttp.requestJson(
      schemaPath("comments", options),
      { method: "GET" },
      requestOptions,
    );
  }

  projections(requestOptions?: RequestOptions): Promise<string[]> {
    return this.metadataHttp.requestJson(
      "/comments/projections",
      { method: "GET" },
      requestOptions,
    );
  }

  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<CommentCollectionDocument> {
    return this.http.requestJson(
      collectionPath("/comments", options),
      { method: "GET" },
      requestOptions,
    );
  }

  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<CommentResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("comments", identifier)}${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  node(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<NodeResourceDocument> {
    return this.http.requestJson(
      `${resourcePath("comments", identifier)}/node`,
      { method: "GET" },
      requestOptions,
    );
  }

  create(
    request: CommentCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<CommentResourceDocument> {
    return this.http.requestJson(
      "/comments",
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
    request: CommentUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<CommentResourceDocument> {
    return this.http.requestJson(
      resourcePath("comments", identifier),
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
      resourcePath("comments", identifier),
      { method: "DELETE" },
      requestOptions,
    );
  }
}
