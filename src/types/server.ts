import type { RequestOptions } from "./config.js";

export interface ServerInfo {
  instance_id: string;
  api_major_version: string;
  api_minor_version: string;
  api_revision_version: string;
  api_prefix: string;
  aiida_version: string;
  profile_name: string | null;
  profile_uuid: string | null;
  /** Older API servers omit this capability. */
  profile_scoped?: boolean;
  read_only: boolean;
}

export interface ServerEndpoint {
  path: string;
  group: string | null;
  methods: string[];
  description: string;
}

export interface ServerEndpoints {
  endpoints: ServerEndpoint[];
}

export interface ServerClient {
  info(requestOptions?: RequestOptions): Promise<ServerInfo>;
  endpoints(requestOptions?: RequestOptions): Promise<ServerEndpoints>;
  endpointsTable(requestOptions?: RequestOptions): Promise<string>;
  /** Request a restart; resolution means accepted, not ready. */
  restart(requestOptions?: RequestOptions): Promise<void>;
}
