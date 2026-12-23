import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient, JsonApiError } from "../src";

describe("AiidaRestClient comments", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("routes metadata globally and comments and node relationships by profile", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn().mockImplementation((input: string) => {
      const url = new URL(input);
      calls.push(`${url.pathname}${url.search}`);
      const data = url.pathname.endsWith("/node")
        ? { type: "nodes", id: "node-uuid" }
        : url.pathname.endsWith("/comment-uuid")
          ? {
              type: "comments", id: "comment-uuid", attributes: { content: "hello" },
              relationships: { node: { data: { type: "nodes", id: "node-uuid" } } },
            }
          : [];
      return new Response(JSON.stringify({ data }), {
        headers: { "content-type": "application/vnd.api+json" },
      });
    }));
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.comments.schema({ which: "write" });
    await client.comments.projections();
    await client.comments.list({ filters: { content: { eq: "hello" } } });
    const comment = await client.comments.get("comment-uuid", ["node", "user"]);
    expect(comment.data.attributes?.content).toBe("hello");
    expect(comment.data.relationships?.node?.data).toEqual({ type: "nodes", id: "node-uuid" });
    await expect(client.comments.node("comment-uuid")).resolves.toMatchObject({ data: { id: "node-uuid" } });
    await client.nodes.comments(7, { page: { limit: 1 }, include: ["user"] });

    expect(calls).toEqual([
      "/v0/comments/schema?which=write",
      "/v0/comments/projections",
      "/v0/profiles/12345678123442348234123456789abc/comments?filter%5Bcontent%5D%5Beq%5D=%22hello%22",
      "/v0/profiles/12345678123442348234123456789abc/comments/comment-uuid?include=node%2Cuser",
      "/v0/profiles/12345678123442348234123456789abc/comments/comment-uuid/node",
      "/v0/profiles/12345678123442348234123456789abc/nodes/7/comments?page%5Blimit%5D=1&include=user",
    ]);
  });

  test("creates, updates, and deletes comments using the server payloads", async () => {
    const fetchMock = vi.fn().mockImplementation((_input: string, init: RequestInit) =>
      init.method === "DELETE"
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify({
            data: { type: "comments", id: "comment", attributes: { content: "" } },
          }), { headers: { "content-type": "application/vnd.api+json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const base = "https://api.example.org/v0/profiles/12345678123442348234123456789abc/comments";
    await client.comments.create({ node: 5, content: "hello" });
    await expect(client.comments.update("comment", { content: "" }, { headers: { "X-Test": "comment" } }))
      .resolves.toMatchObject({ data: { attributes: { content: "" } } });
    await expect(client.comments.delete("comment")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(1, base, expect.objectContaining({
      method: "POST", headers: expect.objectContaining({ "Content-Type": "application/json" }),
      body: JSON.stringify({ node: 5, content: "hello" }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${base}/comment`, expect.objectContaining({
      method: "PATCH", body: JSON.stringify({ content: "" }),
      headers: expect.objectContaining({ "X-Test": "comment" }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, `${base}/comment`, expect.objectContaining({ method: "DELETE" }));
  });

  test("requires a profile for comment data and propagates comment errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ errors: [{ detail: "Comment not found" }] }),
      { status: 404, headers: { "content-type": "application/vnd.api+json" } },
    ));
    vi.stubGlobal("fetch", fetchMock);
    const discovery = createAiidaRestClient({ baseUrl: "https://api.example.org" });
    await expect(discovery.comments.get(1)).rejects.toThrow("profile UUID is required");
    await expect(discovery.nodes.comments(1)).rejects.toThrow("profile UUID is required");
    expect(fetchMock).not.toHaveBeenCalled();

    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    await expect(client.comments.delete(1)).rejects.toBeInstanceOf(JsonApiError);
  });
});
