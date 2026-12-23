import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient, JsonApiError } from "../src";

describe("AiidaRestClient nodes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("previews and explicitly confirms a node deletion cascade", async () => {
    const fetchMock = vi.fn().mockImplementation((_input: string, init: RequestInit) =>
      init.method === "DELETE"
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify({
            data: {
              type: "node-deletion-previews", id: "node",
              attributes: { nodes: [
                { uuid: "node", pk: 1, node_type: "data.core.int.Int.", label: "" },
                { uuid: "child", pk: 2, node_type: "data.core.int.Int.", label: "child" },
              ] },
            },
          }), { headers: { "content-type": "application/vnd.api+json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const base = "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes/1";
    const options = { traversal_rules: { create_forward: false } };

    await client.nodes.deletionPreview(1);
    const preview = await client.nodes.deletionPreview(1, options);
    expect(preview.data.attributes.nodes.map((node) => node.uuid)).toEqual(["node", "child"]);
    const confirmation = { ...options, confirmed_uuids: ["node", "child"] };
    await expect(client.nodes.delete(1, confirmation, { headers: { "X-Test": "delete" } })).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(1, `${base}/deletion-preview`, expect.objectContaining({
      method: "POST", body: "{}",
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${base}/deletion-preview`, expect.objectContaining({
      method: "POST", body: JSON.stringify(options),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, base, expect.objectContaining({
      method: "DELETE", body: JSON.stringify(confirmation),
      headers: expect.objectContaining({ "Content-Type": "application/json", "X-Test": "delete" }),
    }));
  });

  test("propagates stale node deletion preview conflicts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ errors: [{ detail: "Node deletion cascade changed; request a new preview." }] }),
      { status: 409, headers: { "content-type": "application/vnd.api+json" } },
    )));
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    await expect(client.nodes.delete(1, { confirmed_uuids: ["node"] })).rejects.toBeInstanceOf(JsonApiError);
  });

  test("lists nodes with JSON filters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.nodes.list({
      filters: { node_type: { eq: "data.core.structure.StructureData." } },
      sort: "-ctime",
      page: { limit: 25, offset: 50 },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes?filter%5Bnode_type%5D%5Beq%5D=%22data.core.structure.StructureData.%22&sort=-ctime&page%5Blimit%5D=25&page%5Boffset%5D=50",
      expect.objectContaining({ method: "GET" }),
    );
  });

  test("serializes repeated filters as JSON:API filter parameters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.nodes.list({
      filters: {
        label: { like: "Si%" },
        "attributes.value": { ge: 2, lt: 10 },
        uuid: { in: ["one", "two"] },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes?filter%5Blabel%5D%5Blike%5D=%22Si%25%22&filter%5Battributes.value%5D%5Bge%5D=2&filter%5Battributes.value%5D%5Blt%5D=10&filter%5Buuid%5D%5Bin%5D=%5B%22one%22%2C%22two%22%5D",
      expect.objectContaining({ method: "GET" }),
    );
  });

  test("serializes negated filters with the tilde operator prefix", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.nodes.list({
      filters: {
        "attributes.input_plugin": { "~eq": "quantumespresso.pw" },
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes?filter%5Battributes.input_plugin%5D%5B%7Eeq%5D=%22quantumespresso.pw%22",
      expect.objectContaining({ method: "GET" }),
    );
  });

  test("gets node links with a direction", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              id: "process-uuid:structure-uuid",
              type: "links",
              attributes: {
                link_id: "process-uuid:structure-uuid",
                link_label: "output_structure",
                link_type: "return",
              },
              relationships: {
                target: { data: { id: "structure-uuid", type: "nodes" } },
              },
            },
          ],
        }),
        {
          status: 200,
          headers: { "content-type": "application/vnd.api+json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    const response = await client.nodes.links("node/uuid", "outgoing");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes/node%2Fuuid/links?direction=outgoing",
      expect.objectContaining({ method: "GET" }),
    );
    expect(response.data[0].relationships?.target?.data?.id).toBe(
      "structure-uuid",
    );
  });

  test("gets node attributes from the attributes child resource", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "node-uuid",
            type: "attributes",
            attributes: { cell: [], sites: [] },
          },
        }),
        {
          status: 200,
          headers: { "content-type": "application/vnd.api+json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await expect(client.nodes.attributes("node-uuid")).resolves.toMatchObject({
      data: { attributes: { cell: [], sites: [] } },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes/node-uuid/attributes",
      expect.objectContaining({ method: "GET" }),
    );
  });

  test("covers the nodes read router endpoints", async () => {
    const requestUrls: string[] = [];
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      requestUrls.push(input);
      const binaryResponse =
        input.includes("/repo/contents") || input.includes("/download?");
      return new Response(
        binaryResponse ? "bytes" : JSON.stringify({ data: [] }),
        {
          status: 200,
          headers: {
            "content-type": binaryResponse
              ? "application/octet-stream"
              : "application/vnd.api+json",
          },
        },
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.nodes.schema({
      nodeType: "data.core.structure.StructureData.",
      which: "read",
    });
    await client.nodes.projections("data.core.structure.StructureData.");
    await client.nodes.statistics(7);
    await client.nodes.downloadFormats();
    await client.nodes.types();
    await client.nodes.list();
    await client.nodes.get("123");
    await client.nodes.user("123");
    await client.nodes.computer("123");
    await client.nodes.groups("123");
    await client.nodes.attributes("123", ["parent"]);
    await client.nodes.extras("123", ["parent"]);
    await client.nodes.links("123", "incoming");
    await client.nodes.repoMetadata("123", ["parent"]);
    await client.nodes.repoContents("123", "path/structure.json");
    await client.nodes.download("123", "archive", { include: ["groups"] });

    expect(
      requestUrls.map((url) => {
        const parsed = new URL(url);
        return `${parsed.pathname}${parsed.search}`;
      }),
    ).toEqual([
      "/v0/nodes/schema?type=data.core.structure.StructureData.&which=read",
      "/v0/nodes/projections?type=data.core.structure.StructureData.",
      "/v0/profiles/12345678123442348234123456789abc/nodes/statistics?user=7",
      "/v0/nodes/download-formats",
      "/v0/nodes/types",
      "/v0/profiles/12345678123442348234123456789abc/nodes",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/user",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/computer",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/groups",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/attributes?include=parent",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/extras?include=parent",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/links?direction=incoming",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/repo/metadata?include=parent",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/repo/contents?filename=path%2Fstructure.json",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/download?format=archive&options=%7B%22include%22%3A%5B%22groups%22%5D%7D",
    ]);
  });

  test("routes each nodes read operation to its API endpoint", async () => {
    const requestUrls: string[] = [];
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      requestUrls.push(input);
      const binaryResponse =
        input.includes("/repo/contents") || input.includes("/download?");
      return new Response(
        binaryResponse ? "file-content" : JSON.stringify({ data: [] }),
        {
          status: 200,
          headers: {
            "content-type": binaryResponse
              ? "application/octet-stream"
              : "application/vnd.api+json",
          },
        },
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.nodes.schema({
      nodeType: "data.core.structure.StructureData.",
      which: "read",
    });
    await client.nodes.projections("data.core.structure.StructureData.");
    await client.nodes.statistics(7);
    await client.nodes.downloadFormats();
    await client.nodes.types();
    await client.nodes.list();
    await client.nodes.get("123");
    await client.nodes.user("123");
    await client.nodes.computer("123");
    await client.nodes.groups("123");
    await client.nodes.attributes("123", ["parent"]);
    await client.nodes.extras("123", ["parent"]);
    await client.nodes.links("123", "incoming");
    await client.nodes.repoMetadata("123", ["parent"]);
    await client.nodes.repoContents("123", "path/structure.json");
    await client.nodes.download("123", "archive", { include: ["groups"] });

    expect(
      requestUrls.map((url) => {
        const parsed = new URL(url);
        return `${parsed.pathname}${parsed.search}`;
      }),
    ).toEqual([
      "/v0/nodes/schema?type=data.core.structure.StructureData.&which=read",
      "/v0/nodes/projections?type=data.core.structure.StructureData.",
      "/v0/profiles/12345678123442348234123456789abc/nodes/statistics?user=7",
      "/v0/nodes/download-formats",
      "/v0/nodes/types",
      "/v0/profiles/12345678123442348234123456789abc/nodes",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/user",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/computer",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/groups",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/attributes?include=parent",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/extras?include=parent",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/links?direction=incoming",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/repo/metadata?include=parent",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/repo/contents?filename=path%2Fstructure.json",
      "/v0/profiles/12345678123442348234123456789abc/nodes/123/download?format=archive&options=%7B%22include%22%3A%5B%22groups%22%5D%7D",
    ]);
  });

  test("creates nodes from write attributes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "created-structure-uuid",
            type: "nodes",
            attributes: { pk: 12, label: "Edited structure" },
          },
        }),
        {
          status: 200,
          headers: { "content-type": "application/vnd.api+json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = {
      node_type: "data.core.structure.StructureData.",
      label: "Edited structure",
      attributes: {
        cell: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        pbc1: true,
        pbc2: true,
        pbc3: true,
        kinds: [{ name: "Si", symbols: ["Si"], weights: [1] }],
        sites: [{ kind_name: "Si", position: [0, 0, 0] }],
      },
    };

    const requestOptions = {
      timeout: 2_500,
      headers: { "X-Request-ID": "create-structure" },
    };

    await expect(
      client.nodes.create(request, requestOptions),
    ).resolves.toMatchObject({
      data: { id: "created-structure-uuid" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes",
      expect.objectContaining({
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-Request-ID": "create-structure",
        },
        body: JSON.stringify(request),
      }),
    );
  });

  test("sends the Computer primary key when creating an InstalledCode", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { id: "code-uuid", type: "nodes" } }), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = {
      node_type: "data.core.code.installed.InstalledCode.",
      label: "pw",
      computer: 42,
      attributes: { filepath_executable: "/opt/qe/bin/pw.x", input_plugin: "quantumespresso.pw" },
    };
    await client.nodes.create(request);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes",
      expect.objectContaining({ method: "POST", body: JSON.stringify(request) }),
    );
  });

  test("uploads files through the multipart file-upload endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "created-upf-uuid",
            type: "nodes",
            attributes: { label: "Fe UPF" },
          },
        }),
        {
          status: 200,
          headers: { "content-type": "application/vnd.api+json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = {
      node_type: "data.pseudo.upf.UpfData.",
      label: "Fe UPF",
      attributes: {},
    };
    const file = new File(["pseudo data"], "Fe.upf", {
      type: "application/octet-stream",
    });

    await expect(
      client.nodes.fileUpload(request, [file]),
    ).resolves.toMatchObject({
      data: { id: "created-upf-uuid" },
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes/file-upload",
      expect.objectContaining({ method: "POST" }),
    );
    expect(init?.headers).toEqual({ Accept: "application/json" });
    expect(init?.body).toBeInstanceOf(FormData);
    const body = init?.body as FormData;
    expect(body.get("params")).toBe(JSON.stringify(request));
    expect(body.getAll("files")).toEqual([file]);
  });

  test("updates mutable node fields with PATCH", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "structure-uuid",
            type: "nodes",
            attributes: {
              label: "Updated structure",
              description: "Updated description",
            },
          },
        }),
        {
          status: 200,
          headers: { "content-type": "application/vnd.api+json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = {
      label: "Updated structure",
      description: "Updated description",
    };

    await expect(
      client.nodes.update("structure-uuid", request),
    ).resolves.toMatchObject({
      data: { id: "structure-uuid" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/nodes/structure-uuid",
      expect.objectContaining({
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      }),
    );
  });
});
