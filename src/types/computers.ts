import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";
import type { RequestOptions } from "./config.js";
import type { CollectionQueryOptions, JsonValue, NodeIdentifier } from "./nodes.js";
import type { EntitySchemaOptions } from "./entities.js";

export interface ComputerAttributes extends Record<string, unknown> {
  pk?: number;
  uuid?: string;
  label?: string;
  description?: string;
  hostname?: string;
}

export type ComputerResource = JsonApiResource<ComputerAttributes>;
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

export interface ComputerUpdateRequest {
  label?: string;
  description?: string;
}

/** Setup overrides for a duplicate; authentication is not copied. */
export interface ComputerDuplicateRequest {
  label: string;
  hostname?: string;
  description?: string;
  transport?: string;
  scheduler?: string;
  shebang?: string;
  work_dir?: string;
  mpirun_command?: string;
  mpiprocs_per_machine?: number | null;
  default_memory_per_machine?: number | null;
  prepend_text?: string;
  append_text?: string;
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
  /** Download the setup as YAML without authentication configuration. */
  exportSetup(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<Blob>;
  create(
    request: ComputerCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  configuration(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<ComputerConfigurationDocument>;
  /** Configure using the Computer UUID, not its JSON:API resource ID (PK). */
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
  /** Enable an existing configuration for the specified or default user. */
  enable(
    identifier: NodeIdentifier,
    user?: number,
    requestOptions?: RequestOptions,
  ): Promise<void>;
  /** Disable an existing configuration for the specified or default user. */
  disable(
    identifier: NodeIdentifier,
    user?: number,
    requestOptions?: RequestOptions,
  ): Promise<void>;
  duplicate(
    identifier: NodeIdentifier,
    request: ComputerDuplicateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  update(
    identifier: NodeIdentifier,
    request: ComputerUpdateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  /** Delete only a computer without associated nodes. */
  delete(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<void>;
}
