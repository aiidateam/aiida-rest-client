import type { CodesClient } from "./codes";
import type { CommentsClient } from "./comments";
import type { ComputersClient } from "./computers";
import type { DaemonClient } from "./daemon";
import type { EntryPointsClient } from "./entry-points";
import type { GroupsClient } from "./groups";
import type { NodesClient } from "./nodes";
import type { ProcessesClient } from "./processes";
import type { PluginsClient } from "./plugins";
import type { ProfilesClient } from "./profiles";
import type { QueryBuilderClient } from "./querybuilder";
import type { ServerClient } from "./server";
import type { UsersClient } from "./users";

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
