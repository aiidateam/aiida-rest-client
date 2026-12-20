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
