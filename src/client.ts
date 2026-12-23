import { CodesClientImpl } from "./codes.js";
import { CommentsClientImpl } from "./comments.js";
import { ComputersClientImpl } from "./computers.js";
import { DaemonClientImpl } from "./daemon.js";
import { EntryPointsClientImpl } from "./entry-points.js";
import { GroupsClientImpl } from "./groups.js";
import { HttpClient } from "./http.js";
import { NodesClientImpl } from "./nodes.js";
import { PluginsClientImpl } from "./plugins.js";
import { ProfilesClientImpl } from "./profiles.js";
import { ProcessesClientImpl } from "./processes.js";
import { QueryBuilderClientImpl } from "./querybuilder.js";
import { ServerClientImpl } from "./server.js";
import { UsersClientImpl } from "./users.js";
import type { ClientConfig, DaemonClient } from "./types/index.js";
import type {
  AiidaRestClient,
  CodesClient,
  CommentsClient,
  ComputersClient,
  EntryPointsClient,
  GroupsClient,
  NodesClient,
  ProcessesClient,
  PluginsClient,
  ProfilesClient,
  QueryBuilderClient,
  ServerClient,
  UsersClient,
} from "./types/index.js";

class AiidaRestClientImpl implements AiidaRestClient {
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

  constructor(config: ClientConfig) {
    const apiPrefix = (config.apiPrefix ?? "/v0").replace(/\/$/, "");
    const globalHttp = new HttpClient({
      ...config,
      baseUrl: `${config.baseUrl.replace(/\/$/, "")}`,
      apiPrefix,
    });

    if (
      config.profileUuid !== undefined &&
      !/^(?:[0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
        config.profileUuid,
      )
    ) {
      throw new Error("profileUuid must be a valid UUID.");
    }
    const missingProfile = async (): Promise<never> => {
      throw new Error("A profile UUID is required for this operation.");
    };
    const http = config.profileUuid
      ? new HttpClient({
          ...config,
          apiPrefix: `${apiPrefix}/profiles/${config.profileUuid}`,
        })
      : { requestJson: missingProfile, requestBlob: missingProfile };

    this.codes = new CodesClientImpl(http);
    this.comments = new CommentsClientImpl(http, globalHttp);
    this.computers = new ComputersClientImpl(http, globalHttp);
    this.daemon = new DaemonClientImpl(http);
    this.entryPoints = new EntryPointsClientImpl(globalHttp);
    this.groups = new GroupsClientImpl(http, globalHttp);
    this.nodes = new NodesClientImpl(http, globalHttp);
    this.plugins = new PluginsClientImpl(http);
    this.profiles = new ProfilesClientImpl(globalHttp);
    this.processes = new ProcessesClientImpl(http);
    this.queryBuilder = new QueryBuilderClientImpl(http);
    this.server = new ServerClientImpl(globalHttp);
    this.users = new UsersClientImpl(http, globalHttp);
  }
}

export function createAiidaRestClient(config: ClientConfig): AiidaRestClient {
  return new AiidaRestClientImpl(config);
}
