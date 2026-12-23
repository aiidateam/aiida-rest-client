import type {
  JsonApiCollectionDocument,
  JsonApiResourceDocument,
} from "./types/index.js";

import type {
  NodeAttributesResource,
  NodeCreateRequest,
  NodeDeletionConfirmation,
  NodeDeletionPreviewDocument,
  NodeDeletionPreviewRequest,
  NodeDownloadFormats,
  NodeExtrasResource,
  NodeIdentifier,
  NodeLinkResource,
  NodeUpdateRequest,
  CollectionQueryOptions,
  NodeRelatedResource,
  NodeRepoMetadataResource,
  NodeResource,
  NodeSchema,
  NodeSchemaOptions,
  NodeStatistics,
  NodeType,
  JsonValue,
  NodesClient,
} from "./types/nodes.js";

import type { AiidaHttpClient } from "./types/index.js";
import type { RequestOptions } from "./types/config.js";
import type { CommentCollectionDocument } from "./types/comments.js";
import {
  collectionPath,
  collectionQuery,
  includeQuery,
  resourcePath,
} from "./query.js";

export class NodesClientImpl implements NodesClient {
  constructor(
    private readonly http: AiidaHttpClient,
    private readonly metadataHttp: AiidaHttpClient,
  ) {}

  schema(
    options: NodeSchemaOptions = {},
    requestOptions?: RequestOptions,
  ): Promise<NodeSchema> {
    const params = new URLSearchParams();
    if (options.nodeType) params.set("type", options.nodeType);
    if (options.which) params.set("which", options.which);
    const query = params.toString();
    return this.metadataHttp.requestJson(
      `/nodes/schema${query ? `?${query}` : ""}`,
      { method: "GET" },
      requestOptions,
    );
  }

  projections(
    nodeType?: string,
    requestOptions?: RequestOptions,
  ): Promise<string[]> {
    const params = new URLSearchParams();
    if (nodeType) params.set("type", nodeType);
    const query = params.toString();
    return this.metadataHttp.requestJson(
      `/nodes/projections${query ? `?${query}` : ""}`,
      { method: "GET" },
      requestOptions,
    );
  }

  statistics(
    user?: number,
    requestOptions?: RequestOptions,
  ): Promise<NodeStatistics> {
    const params = new URLSearchParams();
    if (user !== undefined) params.set("user", String(user));
    const query = params.toString();
    return this.http.requestJson(
      `/nodes/statistics${query ? `?${query}` : ""}`,
      { method: "GET" },
      requestOptions,
    );
  }

  downloadFormats(
    requestOptions?: RequestOptions,
  ): Promise<NodeDownloadFormats> {
    return this.metadataHttp.requestJson(
      "/nodes/download-formats",
      { method: "GET" },
      requestOptions,
    );
  }

  types(requestOptions?: RequestOptions): Promise<NodeType[]> {
    return this.metadataHttp.requestJson(
      "/nodes/types",
      { method: "GET" },
      requestOptions,
    );
  }

  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeResource>> {
    return this.http.requestJson(
      collectionPath("/nodes", options),
      {
        method: "GET",
      },
      requestOptions,
    );
  }

  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  user(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeRelatedResource>> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/user`,
      { method: "GET" },
      requestOptions,
    );
  }

  computer(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeRelatedResource>> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/computer`,
      { method: "GET" },
      requestOptions,
    );
  }

  groups(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeRelatedResource>> {
    return this.http.requestJson(
      collectionPath(`${resourcePath("nodes", identifier)}/groups`, options),
      { method: "GET" },
      requestOptions,
    );
  }

  comments(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<CommentCollectionDocument> {
    return this.http.requestJson(
      collectionPath(`${resourcePath("nodes", identifier)}/comments`, options),
      { method: "GET" },
      requestOptions,
    );
  }

  attributes(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeAttributesResource>> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/attributes${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  extras(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeExtrasResource>> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/extras${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  links(
    identifier: NodeIdentifier,
    direction: "incoming" | "outgoing",
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>> {
    const params = new URLSearchParams(collectionQuery(options));
    params.set("direction", direction);
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/links?${params}`,
      { method: "GET" },
      requestOptions,
    );
  }

  repoMetadata(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeRepoMetadataResource>> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/repo/metadata${includeQuery(include)}`,
      { method: "GET" },
      requestOptions,
    );
  }

  repoContents(
    identifier: NodeIdentifier,
    filename?: string,
    requestOptions?: RequestOptions,
  ): Promise<Blob> {
    const params = new URLSearchParams();
    if (filename) params.set("filename", filename);
    const query = params.toString();
    return this.http.requestBlob(
      `${resourcePath("nodes", identifier)}/repo/contents${query ? `?${query}` : ""}`,
      { method: "GET" },
      requestOptions,
    );
  }

  download(
    identifier: NodeIdentifier,
    format: string,
    options?: Record<string, JsonValue>,
    requestOptions?: RequestOptions,
  ): Promise<Blob> {
    const params = new URLSearchParams({ format });
    if (options) params.set("options", JSON.stringify(options));
    return this.http.requestBlob(
      `${resourcePath("nodes", identifier)}/download?${params}`,
      { method: "GET" },
      requestOptions,
    );
  }

  deletionPreview(
    identifier: NodeIdentifier,
    request: NodeDeletionPreviewRequest = {},
    requestOptions?: RequestOptions,
  ): Promise<NodeDeletionPreviewDocument> {
    return this.http.requestJson(
      `${resourcePath("nodes", identifier)}/deletion-preview`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  create(
    request: NodeCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>> {
    return this.http.requestJson(
      "/nodes",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      },
      requestOptions,
    );
  }

  /** Create a node from multipart file content and a JSON `params` payload. */
  fileUpload(
    request: NodeCreateRequest,
    files: File[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>> {
    const formData = new FormData();
    formData.append("params", JSON.stringify(request));
    for (const file of files) {
      formData.append("files", file, file.name);
    }
    return this.http.requestJson(
      "/nodes/file-upload",
      {
        method: "POST",
        body: formData,
      },
      requestOptions,
    );
  }

  update(
    identifier: NodeIdentifier,
    request: NodeUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>> {
    return this.http.requestJson(
      resourcePath("nodes", identifier),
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
    confirmation: NodeDeletionConfirmation,
    requestOptions?: RequestOptions,
  ): Promise<void> {
    return this.http.requestJson(
      resourcePath("nodes", identifier),
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(confirmation),
      },
      requestOptions,
    );
  }
}
