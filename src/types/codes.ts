import type { RequestOptions } from "./config.js";
import type { JsonApiResource, JsonApiResourceDocument } from "./jsonapi.js";
import type { NodeIdentifier } from "./nodes.js";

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

export interface CodesClient {
  /** Check executable accessibility without executing the program. */
  test(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<InstalledCodeTestDocument>;
}
