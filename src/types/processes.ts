import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";
import type {
  CollectionQueryOptions,
  JsonValue,
  NodeIdentifier,
  NodeLinkResource,
  NodeResource,
} from "./nodes.js";
import type { RequestOptions } from "./config.js";

export type ProcessInputs = Record<string, JsonValue>;

export interface ProcessStatusAttributes extends Record<string, unknown> {
  pk: number;
  process_label: string | null;
  node_type: string | null;
  process_type: string | null;
  process_state: string | null;
  process_status: string | null;
  paused: boolean;
  exit_status: number | null;
  exit_message: string | null;
  ctime: string;
  mtime: string;
}

export type ProcessStatusResource = JsonApiResource<ProcessStatusAttributes>;

export interface ProcessReportAttributes extends Record<string, unknown> {
  time: string;
  loggername: string;
  levelname: string;
  message: string | null;
  metadata: Record<string, unknown>;
}

export type ProcessReportResource = JsonApiResource<ProcessReportAttributes>;

export interface CalcJobOutputAttributes extends Record<string, unknown> {
  filename: string;
  content: string;
  offset: number;
  next_offset: number;
  total_size: number;
  available: boolean;
  complete: boolean;
  reset: boolean;
}

export type CalcJobOutputResource = JsonApiResource<CalcJobOutputAttributes>;

export interface ProcessActionAttributes extends Record<string, unknown> {
  action: "play" | "pause" | "kill";
  process_uuid: string;
  process_state: string | null;
  paused: boolean;
}

export type ProcessActionResource = JsonApiResource<ProcessActionAttributes>;

export interface CalcJobOutputOptions {
  path?: string;
  offset?: number;
  limit?: number;
}

export interface ProcessSubmission {
  entryPoint: string;
  inputs: ProcessInputs;
  label?: string;
  description?: string;
}

export interface ProcessesClient {
  /** Download a terminated, sealed process's raw simulation files as a ZIP. */
  dump(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<Blob>;
  submit(
    submission: ProcessSubmission,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<NodeResource>>;
  status(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessStatusResource>>;
  inputs(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>>;
  outputs(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>>;
  children(
    identifier: NodeIdentifier,
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<NodeLinkResource>>;
  paused(
    identifier: NodeIdentifier,
    options?: { offset?: number; limit?: number },
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<ProcessStatusResource>>;
  report(
    identifier: NodeIdentifier,
    options?: { offset?: number; limit?: number },
    requestOptions?: RequestOptions,
  ): Promise<JsonApiCollectionDocument<ProcessReportResource>>;
  calculationOutput(
    identifier: NodeIdentifier,
    options?: CalcJobOutputOptions,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<CalcJobOutputResource>>;
  play(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>>;
  pause(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>>;
  kill(
    identifier: NodeIdentifier,
    force?: boolean,
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument<ProcessActionResource>>;
}
