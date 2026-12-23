import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("createAiidaRestClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("discovers profiles globally and scopes operations to the chosen UUID", async () => {
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Response(
          JSON.stringify({
            jsonapi: { version: "1.0" },
            data: [
              {
                type: "profiles",
                id: "12345678123442348234123456789abc",
                attributes: { name: "default" },
              },
            ],
          }),
          { headers: { "content-type": "application/vnd.api+json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      baseUrl: "https://api.example.org",
      apiPrefix: "/proxy/v0",
      profileUuid: "12345678123442348234123456789abc",
    });

    await client.profiles.list();
    await client.nodes.list();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://api.example.org/proxy/v0/profiles",
      "https://api.example.org/proxy/v0/profiles/12345678123442348234123456789abc/nodes",
    ]);
  });

  test("requires a profile UUID for profile-dependent operations", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      baseUrl: "https://api.example.org",
    });

    await expect(client.daemon.status()).rejects.toThrow(
      "profile UUID is required",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(() =>
      createAiidaRestClient({
        baseUrl: "https://api.example.org",
        profileUuid: "../nodes",
      }),
    ).toThrow("valid UUID");
  });

  test("applies the client signal to global and profile-scoped endpoints", async () => {
    const controller = new AbortController();
    const reason = new DOMException("Client cancelled", "AbortError");
    controller.abort(reason);
    vi.stubGlobal("fetch", vi.fn().mockImplementation(
      (_input: string, init?: RequestInit) =>
        init?.signal?.aborted
          ? Promise.reject(init.signal.reason)
          : Promise.resolve(new Response("{}", {
              headers: { "content-type": "application/json" },
            })),
    ));
    const client = createAiidaRestClient({
      baseUrl: "https://api.example.org",
      profileUuid: "12345678123442348234123456789abc",
      signal: controller.signal,
    });

    await expect(client.users.schema()).rejects.toBe(reason);
    await expect(client.nodes.download(1, "archive")).rejects.toBe(reason);
  });

  test("routes metadata globally without a profile and keeps data scoped", async () => {
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Response(JSON.stringify({ data: [] }), {
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      baseUrl: "https://api.example.org",
      apiPrefix: "/proxy/v0",
    });

    await client.users.schema({ which: "write" });
    await client.users.projections();
    await client.computers.schema();
    await client.computers.projections();
    await client.groups.schema();
    await client.groups.projections();
    await client.nodes.schema({ nodeType: "data.core.int.Int." });
    await client.nodes.projections("data.core.int.Int.");
    await client.nodes.downloadFormats();
    await client.nodes.types();
    await client.entryPoints.calculations();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://api.example.org/proxy/v0/users/schema?which=write",
      "https://api.example.org/proxy/v0/users/projections",
      "https://api.example.org/proxy/v0/computers/schema",
      "https://api.example.org/proxy/v0/computers/projections",
      "https://api.example.org/proxy/v0/groups/schema",
      "https://api.example.org/proxy/v0/groups/projections",
      "https://api.example.org/proxy/v0/nodes/schema?type=data.core.int.Int.",
      "https://api.example.org/proxy/v0/nodes/projections?type=data.core.int.Int.",
      "https://api.example.org/proxy/v0/nodes/download-formats",
      "https://api.example.org/proxy/v0/nodes/types",
      "https://api.example.org/proxy/v0/entry-points/calculations",
    ]);

    for (const request of [
      () => client.users.list(),
      () => client.computers.list(),
      () => client.groups.list(),
      () => client.nodes.list(),
      () => client.nodes.statistics(),
    ]) {
      await expect(request()).rejects.toThrow("profile UUID is required");
    }
    expect(fetchMock).toHaveBeenCalledTimes(11);
  });

  test("wires daemon requests through the configured HTTP client", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          running: true,
          num_workers: 2,
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json",
          },
        },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
      apiPrefix: "/v0",
    });

    await expect(client.daemon.status()).resolves.toEqual({
      running: true,
      num_workers: 2,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/daemon/status",
      expect.objectContaining({
        method: "GET",
      }),
    );
  });
});
