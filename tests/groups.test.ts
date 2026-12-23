import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient groups", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("routes group read and related-resource endpoints", async () => {
    const requestUrls: string[] = [];
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      const url = new URL(input);
      requestUrls.push(`${url.pathname}${url.search}`);
      const payload = url.pathname.endsWith("/schema")
        ? { properties: {} }
        : url.pathname.endsWith("/projections")
          ? ["label"]
          : { data: [] };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.groups.schema();
    await client.groups.projections();
    await client.groups.list({ page: { limit: 5 } });
    await client.groups.get("group-uuid", ["user"]);
    await client.groups.user("group-uuid");
    await client.groups.nodes("group-uuid", { page: { limit: 7 } });
    await client.groups.extras("group-uuid", ["parent"]);

    expect(requestUrls).toEqual([
      "/v0/groups/schema",
      "/v0/groups/projections",
      "/v0/profiles/12345678123442348234123456789abc/groups?page%5Blimit%5D=5",
      "/v0/profiles/12345678123442348234123456789abc/groups/group-uuid?include=user",
      "/v0/profiles/12345678123442348234123456789abc/groups/group-uuid/user",
      "/v0/profiles/12345678123442348234123456789abc/groups/group-uuid/nodes?page%5Blimit%5D=7",
      "/v0/profiles/12345678123442348234123456789abc/groups/group-uuid/extras?include=parent",
    ]);
  });

  test("manages group membership and returns the server's partial results", async () => {
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      const meta = input.endsWith("/add")
        ? { added: ["new"], already_present: ["existing"] }
        : input.endsWith("/remove")
          ? { removed: ["new"], absent: ["absent"] }
          : { moved: ["existing"], absent: [], already_present: ["existing"] };
      return new Response(JSON.stringify({ data: { type: "groups", id: "group" }, meta }), {
        headers: { "content-type": "application/vnd.api+json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const base = "https://api.example.org/v0/profiles/12345678123442348234123456789abc/groups/group";

    const added = await client.groups.addNodes("group", [1, "new"]);
    const removed = await client.groups.removeNodes("group", { nodes: ["new", "absent"] });
    const moved = await client.groups.moveNodes("group", { target: 2, all_nodes: true });

    expect(added.meta).toEqual({ added: ["new"], already_present: ["existing"] });
    expect(removed.meta).toEqual({ removed: ["new"], absent: ["absent"] });
    expect(moved.meta).toEqual({ moved: ["existing"], absent: [], already_present: ["existing"] });
    expect(fetchMock).toHaveBeenNthCalledWith(1, `${base}/nodes/add`, expect.objectContaining({
      method: "POST", headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ nodes: [1, "new"] }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${base}/nodes/remove`, expect.objectContaining({
      method: "POST", body: JSON.stringify({ nodes: ["new", "absent"] }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, `${base}/nodes/move`, expect.objectContaining({
      method: "POST", body: JSON.stringify({ target: 2, all_nodes: true }),
    }));
  });

  test("creates, copies, updates, and deletes groups in the selected profile", async () => {
    const fetchMock = vi.fn().mockImplementation((_input: string, init: RequestInit) =>
      init.method === "DELETE"
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify({ data: { type: "groups", id: "group" } }), {
            headers: { "content-type": "application/vnd.api+json" },
          }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const base = "https://api.example.org/v0/profiles/12345678123442348234123456789abc/groups";
    const create = { label: "source", extras: { nested: { value: 1 } } };
    const update = { description: "updated", extras: { key: false } };

    await client.groups.create(create);
    await client.groups.copy("group", "destination");
    await client.groups.update("group", update, { headers: { "X-Test": "group" } });
    await expect(client.groups.delete("group")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(1, base, expect.objectContaining({
      method: "POST", body: JSON.stringify(create),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${base}/group/copy`, expect.objectContaining({
      method: "POST", body: JSON.stringify({ label: "destination" }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, `${base}/group`, expect.objectContaining({
      method: "PATCH", body: JSON.stringify(update), headers: expect.objectContaining({ "X-Test": "group" }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(4, `${base}/group`, expect.objectContaining({ method: "DELETE" }));
  });
});
