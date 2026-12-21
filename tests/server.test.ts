import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient server", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("reads calculation entry points within the selected profile", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          jsonapi: { version: "1.1" },
          data: [
            {
              type: "calculation-entry-points",
              id: "quantumespresso.pw",
              attributes: { name: "quantumespresso.pw" },
            },
          ],
        }),
        { headers: { "content-type": "application/vnd.api+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      baseUrl: "https://api.example.org",
      profileUuid: "12345678123442348234123456789abc",
    });
    const controller = new AbortController();
    const result = await client.entryPoints.calculations({
      signal: controller.signal,
    });
    expect(result.data[0].attributes?.name).toBe("quantumespresso.pw");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/entry-points/calculations",
      expect.objectContaining({ method: "GET", signal: expect.any(AbortSignal) }),
    );
  });

  test("reads server info and endpoint descriptions", async () => {
    const requestUrls: string[] = [];
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      const url = new URL(input);
      requestUrls.push(`${url.pathname}${url.search}`);
      if (url.pathname === "/v0/server/endpoints/table") {
        return new Response("<table></table>", {
          status: 200,
          headers: { "content-type": "text/html" },
        });
      }

      const payload =
        url.pathname === "/v0/server/info"
          ? {
              api_major_version: "0",
              api_minor_version: "1",
              api_revision_version: "0",
              api_prefix: "/v0",
              aiida_version: "2.9.4",
              profile_name: "default",
              profile_uuid: "76c1060c641d4c919057b1ae2f140c5b",
              profile_scoped: true,
              read_only: false,
            }
          : { endpoints: [] };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      baseUrl: "https://api.example.org",
    });

    await expect(client.server.info()).resolves.toMatchObject({
      api_prefix: "/v0",
      profile_name: "default",
      profile_uuid: "76c1060c641d4c919057b1ae2f140c5b",
      profile_scoped: true,
      read_only: false,
    });
    await expect(client.server.endpoints()).resolves.toEqual({ endpoints: [] });
    await expect(client.server.endpointsTable()).resolves.toBe(
      "<table></table>",
    );

    expect(requestUrls).toEqual([
      "/v0/server/info",
      "/v0/server/endpoints",
      "/v0/server/endpoints/table",
    ]);
  });
});
