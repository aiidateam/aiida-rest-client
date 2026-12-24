# AiiDA REST Client

A REST Client for the AiiDA REST API.

## Status

**🚧 UNDER DEVELOPMENT 🚧**

## Installation

```bash
npm install aiida-rest-client
```

## Usage

```ts
import { createAiidaRestClient } from "aiida-rest-client";
import type { AiidaRestClient } from "aiida-rest-client/types";

const connection = {
  baseUrl: "http://127.0.0.1:8000",
  apiPrefix: "/v0",
  timeout: 30_000,
  headers: { "X-Client-Name": "example" },
};
const discovery = createAiidaRestClient(connection);
const profiles = await discovery.profiles.list();
if (profiles.data.length !== 1) {
  throw new Error("Select an available AiiDA profile.");
}
const client: AiidaRestClient = createAiidaRestClient({
  ...connection,
  profileUuid: profiles.data[0].id,
});

const status = await client.daemon.status({
  timeout: 5_000,
  headers: { "X-Request-ID": "status-check" },
});
const workers = await client.daemon.workers();
```

Runtime values are exported from `aiida-rest-client`; public TypeScript types
are exported from `aiida-rest-client/types`.
The published ES modules work with Node's native ESM resolver and compatible
bundlers.
`apiPrefix` identifies the global versioned API; `profileUuid` selects the
profile for all profile-dependent methods. Server and profile discovery,
calculation entry points, schemas, projections, node types, and node download
formats remain global and work without a profile UUID. Profile-dependent
methods reject locally when no UUID is set.
Keep the selected UUID stable for the lifetime of an application session.

Every endpoint accepts an optional `RequestOptions` object as its last
argument. Client-level `timeout` (in milliseconds), headers, and `AbortSignal`
are defaults. A per-request timeout or signal replaces the corresponding
client-level value; per-request headers override client headers, while
endpoint-required headers such as `Content-Type` take precedence. An aborted
client-level signal remains aborted for future requests unless a per-request
signal replaces it. Timeout errors are reported as HTTP-style 408
`JsonApiError`s; caller cancellation propagates the abort reason.

Endpoints that already take arguments keep those arguments first. For example:

```ts
const nodes = await client.nodes.list(
  { filters: { node_type: { eq: "data.core.structure.StructureData." } } },
  { timeout: 10_000 },
);

// Use undefined to skip an optional endpoint argument.
const controller = new AbortController();
const node = await client.nodes.get(
  "123e4567-e89b-12d3-a456-426614174000",
  undefined,
  { signal: controller.signal },
);
```

## Available methods

### Entry points

- `client.entryPoints.calculations(requestOptions)` lists registered
  `aiida.calculations` names at `/v0/entry-points/calculations`. Registration
  does not guarantee a plugin loads.

### Daemon

- `client.daemon.status(requestOptions)`
- `client.daemon.workers(requestOptions)`
- `client.daemon.start(requestOptions)`
- `client.daemon.stop(requestOptions)`
- `client.daemon.restart(requestOptions)`
- `client.daemon.increase(amount, requestOptions)`
- `client.daemon.decrease(amount, requestOptions)`

### Codes

- `client.codes.exportSetup(identifier, requestOptions)`
- `client.codes.test(identifier, requestOptions)`
- `client.codes.duplicate(identifier, request, requestOptions)`
- `client.codes.hide(identifier, requestOptions)`
- `client.codes.reveal(identifier, requestOptions)`

Code identifiers are node UUIDs or integer PKs. Use the nodes client for CRUD.
`exportSetup` returns a Blob containing CLI setup YAML for installed and
containerized Codes, or a ZIP containing `code.yaml` and `files/` for a
PortableCode. After extracting a portable export, import it with
`verdi code create core.code.portable --config code.yaml --filepath-files "$PWD/files"`;
the CLI requires the absolute path override. Exports are setup files, not
provenance archives, and are available in read-only mode.

`duplicate` requires a new `label` and accepts the `CodeDuplicateRequest`
setup overrides. It returns a JSON:API nodes resource, copies setup and
repository files but not extras or provenance links, and assigns the duplicate
to the profile's default user. The new Code is visible; `hide_original: true`
hides the original only after successful duplication. The server validates
subtype-specific fields and label uniqueness; concurrent creates must be
serialized by the caller. `hide` and `reveal` are idempotent and affect the
default CLI listing.

`test` calls `POST /codes/{identifier}/test` to check an InstalledCode's
absolute executable path without running the program. Inspect the returned
status: relative paths are skipped, and network or remote-check failures are
not successful tests. Use a request timeout longer than the server's diagnostic
timeout.

### Nodes

- `client.nodes.schema({ nodeType, which }, requestOptions)`
- `client.nodes.projections(nodeType, requestOptions)`
- `client.nodes.statistics(user, requestOptions)`
- `client.nodes.downloadFormats(requestOptions)`
- `client.nodes.types(requestOptions)`
- `client.nodes.list({ filters, sort, page: { limit, offset }, include }, requestOptions)`
- `client.nodes.get(identifier, include, requestOptions)`
- `client.nodes.user(identifier, requestOptions)`
- `client.nodes.computer(identifier, requestOptions)`
- `client.nodes.groups(identifier, options, requestOptions)`
- `client.nodes.comments(identifier, options, requestOptions)`
- `client.nodes.attributes(identifier, include, requestOptions)`
- `client.nodes.extras(identifier, include, requestOptions)`
- `client.nodes.links(identifier, direction, options, requestOptions)`
- `client.nodes.repoMetadata(identifier, include, requestOptions)`
- `client.nodes.repoContents(identifier, filename, requestOptions)`
- `client.nodes.download(identifier, format, options, requestOptions)`
- `client.nodes.deletionPreview(identifier, request, requestOptions)`
- `client.nodes.create(request, requestOptions)`
- `client.nodes.fileUpload(request, files, requestOptions)`
- `client.nodes.update(identifier, request, requestOptions)`
- `client.nodes.delete(identifier, confirmation, requestOptions)`

Node identifiers accept UUIDs or integer PKs. Updates merge extras by key.

Node deletion requires an explicit preview and confirmation of the complete
cascade. Use the same traversal rules for both requests:

```ts
const options = { traversal_rules: { create_forward: false } };
const preview = await client.nodes.deletionPreview(nodeUuid, options);
// Review every node before confirming deletion.
await client.nodes.delete(nodeUuid, {
  ...options,
  confirmed_uuids: preview.data.attributes.nodes.map((node) => node.uuid),
});
```

If the cascade changes, the server rejects the deletion with a conflict; fetch
and review a new preview. The server notes that provenance changes can still
occur between its comparison and the deletion transaction.

Node type entries link to their global schema and projections; they do not
include a profile-specific nodes link. Node types and download formats use
`/v0/nodes/types` and `/v0/nodes/download-formats` respectively.
Schemas and projections for nodes, users, computers, and groups use the
global `/v0/{entity}/schema` and `/v0/{entity}/projections` paths.

For node types associated with a Computer, such as `InstalledCode`,
`create` accepts the Computer's integer primary key in `request.computer`.

Repository-content and node-download methods return a browser `Blob`; the
remaining methods follow the response shapes of the AiiDA REST API nodes
read router.

`fileUpload()` creates a node through `POST /nodes/file-upload`. It sends the
node creation request as the multipart `params` field and appends each browser
`File` to the repeated `files` fields. The browser sets the multipart
`Content-Type` boundary; do not set that header manually. `RequestOptions` can
be supplied as the third argument.

### Comments

- `client.comments.schema({ which }, requestOptions)`
- `client.comments.projections(requestOptions)`
- `client.comments.list(options, requestOptions)`
- `client.comments.get(identifier, include, requestOptions)`
- `client.comments.node(identifier, requestOptions)`
- `client.comments.create(request, requestOptions)`
- `client.comments.update(identifier, request, requestOptions)`
- `client.comments.delete(identifier, requestOptions)`

Comment identifiers accept UUIDs or integer PKs. Create with
`{ node: nodeIdentifier, content: "..." }`; the server assigns the profile's
default user. Update accepts `{ content: "..." }`, including an empty string.
Use `nodes.comments` to list a node's comments and `comments.node` to get its
node. Schema and projections are global; all other operations are
profile-scoped.

### QueryBuilder

- `client.queryBuilder.execute(query, { full }, requestOptions)`

`query` uses the JSON representation accepted by `POST /querybuilder`.
AuthInfo path items use `orm_base: "authinfo"` and can join a Code through
its Computer to a User.

### Computers

- `client.computers.schema({ which }, requestOptions)`
- `client.computers.projections(requestOptions)`
- `client.computers.list(options, requestOptions)`
- `client.computers.get(identifier, include, requestOptions)`
- `client.computers.metadata(identifier, include, requestOptions)`
- `client.computers.exportSetup(identifier, requestOptions)`
- `client.computers.create(request, requestOptions)`
- `client.computers.configuration(identifier, requestOptions)`
- `client.computers.configure(computerUuid, options, requestOptions)`
- `client.computers.test(identifier, requestOptions)`
- `client.computers.enable(identifier, user, requestOptions)`
- `client.computers.disable(identifier, user, requestOptions)`
- `client.computers.duplicate(identifier, request, requestOptions)`
- `client.computers.update(identifier, request, requestOptions)`
- `client.computers.delete(identifier, requestOptions)`

`exportSetup` returns a YAML Blob without authentication configuration.
`enable` and `disable` operate on an existing configuration for the given user
PK, or the default user if omitted. `duplicate` copies setup but not
authentication. Only label and description can be updated. Deletion fails if
the Computer has associated nodes.

Computer testing runs remote commands and may create a work directory and
temporary files. Use a request timeout longer than the server's diagnostic
timeout (for example, `{ timeout: 75_000 }` for a 60-second server timeout).
Inspect each check and the cleanup state; a successful HTTP response does not
mean every check passed.

`configuration` reports whether a Computer is configured for the profile's
default user and, if so, whether it is enabled. It never returns authentication
parameters.

`configure` partially updates the default user's transport options. It supports
only `core.local` and `core.ssh`; SSH requires `RejectPolicy`. A configured
`proxy_command` runs on the API host when the transport connects. Omitted
options are unchanged, concurrent updates should be serialized, and the response
does not expose authentication parameters. Establish trusted host keys
separately before connecting.

Pass `{ expectedConfigured: false }` as the third argument to reject an update
if configuration presence has changed. This is not an atomic or versioned
concurrency check. The same argument also accepts ordinary request options.

Computer endpoints accept UUIDs or integer PKs. A Computer resource's
`data.id` is its PK as a string; its UUID is in `data.attributes.uuid` when
returned. Unlike the other methods, `configure` requires the UUID because the
JSON:API configuration resource ID must match it.

Creation uses the REST API's Computer write model and does not configure its
transport for the user:

```ts
const computer = await client.computers.create({
  label: "localhost",
  hostname: "localhost",
  transport_type: "core.local",
  scheduler_type: "core.direct",
});
```

### Users

- `client.users.schema({ which }, requestOptions)`
- `client.users.projections(requestOptions)`
- `client.users.default(requestOptions)`
- `client.users.list(options, requestOptions)`
- `client.users.get(identifier, include, requestOptions)`
- `client.users.create(request, requestOptions)`

User identifiers are integer user IDs.
Creation accepts an email and optional `first_name`, `last_name`, and
`institution`; it does not change the profile's default user.

The default User resource includes `meta.available_computer_uuids`, listing
Computers configured and enabled for the active profile user. Authentication
parameters are not returned.

### Groups

- `client.groups.schema({ which }, requestOptions)`
- `client.groups.projections(requestOptions)`
- `client.groups.list(options, requestOptions)`
- `client.groups.get(identifier, include, requestOptions)`
- `client.groups.user(identifier, requestOptions)`
- `client.groups.nodes(identifier, options, requestOptions)`
- `client.groups.extras(identifier, include, requestOptions)`
- `client.groups.addNodes(identifier, nodes, requestOptions)`
- `client.groups.removeNodes(identifier, selection, requestOptions)`
- `client.groups.moveNodes(identifier, request, requestOptions)`
- `client.groups.copy(identifier, label, requestOptions)`
- `client.groups.create(request, requestOptions)`
- `client.groups.update(identifier, request, requestOptions)`
- `client.groups.delete(identifier, requestOptions)`

Group and node identifiers accept UUIDs or integer PKs. To remove or move,
select either `{ nodes: [...] }` or `{ all_nodes: true }`; moves also require
`target`. Membership results report affected and skipped node UUIDs in
`meta`. Copy merges membership into an existing destination or creates one;
it does not copy description or extras. Updates merge extras, and deleting a
group does not delete its nodes.

### Server

- `client.profiles.list(requestOptions)`
- `client.server.info(requestOptions)`
- `client.server.endpoints(requestOptions)`
- `client.server.endpointsTable(requestOptions)`
- `client.server.restart(requestOptions)`

`info()` reports the API's loaded `profile_name` and `profile_uuid` (or `null`
if no profile is loaded), and whether state-changing routes are disabled in
`read_only`. The UUID identifies the profile configuration, not the API's
authenticity; copied profiles can share a UUID.
These fields require a server version that provides them.
`profiles.list()` returns a JSON:API collection of available profile UUIDs and
names. `profile_scoped` indicates profile-dependent routes enforce their UUID;
older servers may omit this capability.

`endpointsTable()` returns the server's HTML endpoint table as a string.
`restart()` requests a CLI-managed server restart. Its resolution only confirms
acceptance. On a single-instance server, record `info().instance_id` first and
poll until it changes, with a bounded timeout. Older servers omit the ID, and
different workers or app instances can have different IDs without a restart.
A changed ID does not establish that every plugin is healthy. Restart is
unavailable in read-only mode, development `--watch` mode, multi-worker servers,
and external ASGI hosts; see the server documentation for failure and
authorization details.

### Processes

- `client.processes.submit({ entryPoint, inputs, label, description }, requestOptions)`

Submission creates a process through `POST /processes`. Node references in `inputs`
use AiiDA REST API keys ending in `.uuid`, for example
`{ "structure.uuid": "<uuid>" }`. The client places label and description in
the process metadata as well as serializing the endpoint's top-level label.

Process monitoring and controls use process-scoped routes:

- `client.processes.status(identifier, requestOptions)`
- `client.processes.dump(identifier, requestOptions)`
- `client.processes.children(identifier, options, requestOptions)`
- `client.processes.inputs(identifier, options, requestOptions)`
- `client.processes.outputs(identifier, options, requestOptions)`
- `client.processes.paused(identifier, options, requestOptions)`
- `client.processes.report(identifier, options, requestOptions)`
- `client.processes.calculationOutput(identifier, { path, offset, limit }, requestOptions)`
- `client.processes.play(identifier, requestOptions)`
- `client.processes.pause(identifier, requestOptions)`
- `client.processes.kill(identifier, force, requestOptions)`

`dump()` calls `GET /processes/{identifier}/dump` and returns a `Blob` containing
a ZIP of AiiDA's process dump. The process must be terminated and sealed.
It includes stored simulation files from called subprocesses, not remote
working-directory files, and is not an importable AiiDA archive. The endpoint
is available in read-only mode. Request options support timeout, custom headers,
and caller cancellation.
For an importable provenance archive, use
`client.nodes.download(identifier, "archive", options, requestOptions)` instead.

CalcJob output reads return the full available snapshot when `offset` and
`limit` are omitted. For incremental reads, pass an offset and limit; the
response includes the next byte offset, completion state, and whether the file
was reset.

### Router plugins

- `client.plugins.get<TResponse>(pluginName, endpointPath, query, requestOptions)`
- `client.plugins.post<TRequest, TResponse>(pluginName, endpointPath, request, requestOptions)`

Plugin endpoints are mounted by `aiida-restapi` under
`/v0/profiles/{profile_uuid}/plugins/{entry-point-name}/`. `endpointPath` is relative to that namespace
and contains path segments without a leading slash. The plugin response type is
defined by the plugin package, so provide it as the generic response type.
`plugins.post` defaults to `application/json`; pass a `Content-Type` request
header of `application/vnd.api+json` when the request body is a JSON:API
document:

```ts
interface ProtocolDefaults {
  protocol: string;
  pseudo_family: string;
}

const defaults = await client.plugins.get<ProtocolDefaults>(
  "aiidalab_qe",
  "defaults/protocol/balanced",
);

const structureDefaults = await client.plugins.post<
  { structure_uuid: string },
  { initial_magnetic_moments: Record<string, number> }
>("aiidalab_qe", "defaults/structure", {
  structure_uuid: "structure-uuid",
});
```
