import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient plugins", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("gets a namespaced plugin endpoint with query parameters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ value: 42 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await expect(
      client.plugins.get<{ value: number }>(
        "aiidalab_qe",
        "defaults/protocol/balanced",
        { include: "smearing", count: 2 },
        { timeout: 2_500 },
      ),
    ).resolves.toEqual({ value: 42 });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/plugins/aiidalab_qe/defaults/protocol/balanced?include=smearing&count=2",
      expect.objectContaining({ method: "GET" }),
    );
  });

  test("posts JSON to a namespaced plugin endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ moments: { Fe: 2.5 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = {
      structure_uuid: "structure-uuid",
      pseudo_family: "SSSP/1.3/PBEsol/efficiency",
    };

    await expect(
      client.plugins.post<typeof request, { moments: Record<string, number> }>(
        "aiidalab_qe",
        "defaults/structure",
        request,
      ),
    ).resolves.toEqual({ moments: { Fe: 2.5 } });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/plugins/aiidalab_qe/defaults/structure",
      expect.objectContaining({
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
      }),
    );
  });

  test("allows a plugin to send a JSON:API request document", async () => {
    let init: RequestInit | undefined;
    const fetchMock = vi.fn(async (_input: string, requestInit?: RequestInit) => {
      init = requestInit;
      return new Response(JSON.stringify({ data: {} }), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await client.plugins.post(
      "resources",
      "registries/discover",
      { data: { type: "resource-registry-source", id: "registry" } },
      {
        headers: {
          "content-type": "application/vnd.api+json",
          "X-Request-ID": "test",
        },
      },
    );

    const headers = new Headers(init?.headers);
    expect(headers.get("content-type")).toBe("application/vnd.api+json");
    expect(headers.get("x-request-id")).toBe("test");
  });

  test.each([
    ["../nodes", "Plugin endpoint paths"],
    ["/nodes", "Plugin endpoint paths"],
    ["nodes//metadata", "Plugin endpoint paths"],
  ])("rejects unsafe plugin endpoint path %s", (path, message) => {
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    expect(() => client.plugins.get("aiidalab_qe", path)).toThrow(message);
  });

  test("rejects invalid plugin names", () => {
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    expect(() =>
      client.plugins.get("../aiidalab_qe", "defaults/protocol/balanced"),
    ).toThrow("Plugin names may contain only");
  });
});
