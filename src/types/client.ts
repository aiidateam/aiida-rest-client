import type { CodesClient } from "./codes.js";
import type { CommentsClient } from "./comments.js";
import type { ComputersClient } from "./computers.js";
import type { DaemonClient } from "./daemon.js";
import type { EntryPointsClient } from "./entry-points.js";
import type { GroupsClient } from "./groups.js";
import type { NodesClient } from "./nodes.js";
import type { ProcessesClient } from "./processes.js";
import type { PluginsClient } from "./plugins.js";
import type { ProfilesClient } from "./profiles.js";
import type { QueryBuilderClient } from "./querybuilder.js";
import type { ServerClient } from "./server.js";
import type { UsersClient } from "./users.js";

export interface AiidaRestClient {
  readonly codes: CodesClient;
  readonly comments: CommentsClient;
  readonly computers: ComputersClient;
  readonly daemon: DaemonClient;
  readonly entryPoints: EntryPointsClient;
  readonly groups: GroupsClient;
  readonly nodes: NodesClient;
  readonly processes: ProcessesClient;
  readonly plugins: PluginsClient;
  readonly profiles: ProfilesClient;
  readonly queryBuilder: QueryBuilderClient;
  readonly server: ServerClient;
  readonly users: UsersClient;
}
