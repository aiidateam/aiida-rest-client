import { CodesClientImpl } from "./codes";
import { CommentsClientImpl } from "./comments";
import { ComputersClientImpl } from "./computers";
import { DaemonClientImpl } from "./daemon";
import { EntryPointsClientImpl } from "./entry-points";
import { GroupsClientImpl } from "./groups";
import { HttpClient } from "./http";
import { NodesClientImpl } from "./nodes";
import { PluginsClientImpl } from "./plugins";
import { ProfilesClientImpl } from "./profiles";
import { ProcessesClientImpl } from "./processes";
import { QueryBuilderClientImpl } from "./querybuilder";
import { ServerClientImpl } from "./server";
import { UsersClientImpl } from "./users";
import type { ClientConfig, DaemonClient } from "./types";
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
} from "./types";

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
