import type { RequestOptions } from "./config.js";
import type { JsonApiResource, JsonApiResourceDocument } from "./jsonapi.js";
import type { NodeIdentifier, NodeResourceDocument } from "./nodes.js";

export type InstalledCodeTestAttributes = {
  status: "passed" | "failed" | "skipped" | "timed_out";
  reason?:
    | "relative_path"
    | "not_file"
    | "not_executable"
    | "check_failed"
    | "connection_or_check_failed";
};

export type InstalledCodeTestDocument = JsonApiResourceDocument<
  JsonApiResource<InstalledCodeTestAttributes>
>;

/** Setup overrides for a duplicate; subtype-specific fields are checked by the server. */
export interface CodeDuplicateRequest {
  label: string;
  description?: string;
  default_calc_job_plugin?: string | null;
  prepend_text?: string;
  append_text?: string;
  use_double_quotes?: boolean;
  with_mpi?: boolean | null;
  wrap_cmdline_params?: boolean;
  computer?: NodeIdentifier;
  filepath_executable?: string;
  engine_command?: string;
  image_name?: string;
  hide_original?: boolean;
}

export interface CodesClient {
  /** Download CLI setup YAML, or a ZIP with setup and files for a PortableCode. */
  exportSetup(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<Blob>;
  /** Check executable accessibility without executing the program. */
  test(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<InstalledCodeTestDocument>;
  /** Duplicate setup and repository files without extras or provenance links. */
  duplicate(
    identifier: NodeIdentifier,
    request: CodeDuplicateRequest,
    requestOptions?: RequestOptions,
  ): Promise<NodeResourceDocument>;
  /** Hide a Code from the default CLI listing. */
  hide(identifier: NodeIdentifier, requestOptions?: RequestOptions): Promise<void>;
  /** Reveal a Code in the default CLI listing. */
  reveal(identifier: NodeIdentifier, requestOptions?: RequestOptions): Promise<void>;
}
