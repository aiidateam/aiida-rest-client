import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi";
import type { RequestOptions } from "./config";
import type { CollectionQueryOptions, JsonValue, NodeIdentifier } from "./nodes";
import type { EntitySchemaOptions } from "./entities";

export type ComputerResource = JsonApiResource;
export type ComputerCollectionDocument =
  JsonApiCollectionDocument<ComputerResource>;
export type ComputerResourceDocument =
  JsonApiResourceDocument<ComputerResource>;

export type ComputerConfigurationAttributes =
  | { configured: false; enabled?: never }
  | { configured: true; enabled: boolean };
export type ComputerConfigurationDocument = JsonApiResourceDocument<
  JsonApiResource<ComputerConfigurationAttributes>
>;

export type ComputerTestCheck = {
  name: "connection" | "shell" | "scheduler" | "username" | "workdir" | "cleanup";
  status: "passed" | "failed" | "skipped";
  detail?: string;
};

export type ComputerTestAttributes = {
  status: "completed" | "timed_out";
  checks: ComputerTestCheck[];
  cleanup: "not_needed" | "complete" | "failed" | "unknown";
};

export type ComputerTestDocument = JsonApiResourceDocument<
  JsonApiResource<ComputerTestAttributes>
>;

/** Supported options for core.local and core.ssh; omitted options are unchanged. */
export interface ComputerConfigurationOptions {
  username?: string;
  port?: number;
  look_for_keys?: boolean;
  key_filename?: string;
  timeout?: number;
  allow_agent?: boolean;
  proxy_jump?: string;
  proxy_command?: string;
  compress?: boolean;
  gss_auth?: boolean;
  gss_kex?: boolean;
  gss_deleg_creds?: boolean;
  gss_host?: string;
  load_system_host_keys?: boolean;
  key_policy?: "RejectPolicy";
  use_login_shell?: boolean;
  safe_interval?: number;
}

/** Request controls for a Computer configuration update. */
export interface ComputerConfigureRequestOptions extends RequestOptions {
  /** Reject if configuration presence has changed; not a version check. */
  expectedConfigured?: boolean;
}

export interface ComputerCreateRequest {
  label: string;
  hostname: string;
  transport_type: string;
  scheduler_type: string;
  description?: string;
  metadata?: Record<string, JsonValue>;
}

export interface ComputersClient {
  schema(
    options?: EntitySchemaOptions,
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>>;
  projections(requestOptions?: RequestOptions): Promise<string[]>;
  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<ComputerCollectionDocument>;
  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  metadata(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument>;
  create(
    request: ComputerCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  configuration(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<ComputerConfigurationDocument>;
  configure(
    computerUuid: string,
    options: ComputerConfigurationOptions,
    requestOptions?: ComputerConfigureRequestOptions,
  ): Promise<ComputerConfigurationDocument>;
  /** Executes diagnostics and may create a remote work directory and temporary files. */
  test(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<ComputerTestDocument>;
}
