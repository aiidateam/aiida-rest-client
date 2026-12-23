import type {
  JsonApiCollectionDocument,
  JsonApiResourceDocument,
  AiidaHttpClient,
} from "./types/index.js";
import type {
  CollectionQueryOptions,
  NodeIdentifier,
  NodeLinkResource,
  NodeResource,
} from "./types/nodes.js";
import type { RequestOptions } from "./types/config.js";
import type {
  CalcJobOutputOptions,
  CalcJobOutputResource,
  ProcessActionResource,
  ProcessReportResource,
  ProcessStatusResource,
  ProcessSubmission,
  ProcessesClient,
} from "./types/processes.js";
import { collectionPath, resourcePath } from "./query.js";

export class ProcessesClientImpl implements ProcessesClient {
  constructor(private readonly http: AiidaHttpClient) {}

  dump(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<Blob> {
    return this.http.requestBlob(
      `${resourcePath("processes", identifier)}/dump`,
      { method: "GET" },
      requestOptions,
    );
  }

  submit(
    submission: ProcessSubmission,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>> {
    const submittedMetadata = submission.inputs.metadata;
    if (
      submittedMetadata !== undefined &&
      (!submittedMetadata ||
        typeof submittedMetadata !== "object" ||
        Array.isArray(submittedMetadata))
    ) {
      throw new TypeError("Process input metadata must be an object.");
    }
    const existingMetadata =
      submittedMetadata &&
      typeof submittedMetadata === "object" &&
      !Array.isArray(submittedMetadata)
        ? submittedMetadata
        : {};
    const metadata = {
      ...existingMetadata,
      ...(submission.label ? { label: submission.label } : {}),
      ...(submission.description
        ? { description: submission.description }
        : {}),
    };
    const inputs = {
      ...submission.inputs,
      ...(Object.keys(metadata).length ? { metadata } : {}),
    };

    return this.http.requestJson<JsonApiResourceDocument<NodeResource>>(
      "/processes",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: submission.label ?? "",
          entry_point: submission.entryPoint,
          inputs,
        }),
      },
      requestOptions,
    );
  }

  status(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessStatusResource>> {
    return this.http.requestJson(
      `${resourcePath("processes", identifier)}/status`,
      { method: "GET" },
      requestOptions,
    );
  }

  inputs(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>> {
    return this.http.requestJson(
      collectionPath(
        `${resourcePath("processes", identifier)}/inputs`,
        options,
      ),
      { method: "GET" },
      requestOptions,
    );
  }

  outputs(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>> {
    return this.http.requestJson(
      collectionPath(
        `${resourcePath("processes", identifier)}/outputs`,
        options,
      ),
      { method: "GET" },
      requestOptions,
    );
  }

  children(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>> {
    return this.http.requestJson(
      collectionPath(
        `${resourcePath("processes", identifier)}/children`,
        options,
      ),
      { method: "GET" },
      requestOptions,
    );
  }

  paused(
    identifier: NodeIdentifier,
    options: { offset?: number; limit?: number } = {},
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<ProcessStatusResource>> {
    return this.http.requestJson(
      this.processCollectionUrl(identifier, "paused", options),
      { method: "GET" },
      requestOptions,
    );
  }

  report(
    identifier: NodeIdentifier,
    options: { offset?: number; limit?: number } = {},
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<ProcessReportResource>> {
    return this.http.requestJson(
      this.processCollectionUrl(identifier, "report", options),
      { method: "GET" },
      requestOptions,
    );
  }

  calculationOutput(
    identifier: NodeIdentifier,
    options: CalcJobOutputOptions = {},
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<CalcJobOutputResource>> {
    const params = new URLSearchParams();
    if (options.path) params.set("path", options.path);
    if (options.offset !== undefined)
      params.set("offset", String(options.offset));
    if (options.limit !== undefined) params.set("limit", String(options.limit));
    const query = params.toString();
    const path = `/processes/calculations/${encodeURIComponent(String(identifier))}/output`;
    return this.http.requestJson(
      `${path}${query ? `?${query}` : ""}`,
      { method: "GET" },
      requestOptions,
    );
  }

  play(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>> {
    return this.control(identifier, "play", requestOptions);
  }

  pause(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>> {
    return this.control(identifier, "pause", requestOptions);
  }

  kill(
    identifier: NodeIdentifier,
    force = false,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>> {
    const query = force ? "?force=true" : "";
    return this.http.requestJson(
      `${resourcePath("processes", identifier)}/kill${query}`,
      { method: "POST" },
      requestOptions,
    );
  }

  private control(
    identifier: NodeIdentifier,
    action: "play" | "pause",
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>> {
    return this.http.requestJson(
      `${resourcePath("processes", identifier)}/${action}`,
      { method: "POST" },
      requestOptions,
    );
  }

  private processCollectionUrl(
    identifier: NodeIdentifier,
    collection: "paused" | "report",
    options: { offset?: number; limit?: number },
  ) {
    const params = new URLSearchParams();
    if (options.limit !== undefined) params.set("limit", String(options.limit));
    if (options.offset !== undefined)
      params.set("offset", String(options.offset));
    const query = params.toString();
    const path = `${resourcePath("processes", identifier)}/${collection}`;
    return `${path}${query ? `?${query}` : ""}`;
  }
}
