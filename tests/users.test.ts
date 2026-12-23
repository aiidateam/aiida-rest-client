import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient users", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("routes user read endpoints", async () => {
    const requestUrls: string[] = [];
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      const url = new URL(input);
      requestUrls.push(`${url.pathname}${url.search}`);
      const payload = url.pathname.endsWith("/schema")
        ? { properties: {} }
        : url.pathname.endsWith("/projections")
          ? ["email"]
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

    await client.users.schema();
    await client.users.projections();
    await client.users.default();
    await client.users.list({ page: { limit: 3 } });
    await client.users.get(4, ["groups"]);

    expect(requestUrls).toEqual([
      "/v0/users/schema",
      "/v0/users/projections",
      "/v0/profiles/12345678123442348234123456789abc/users/default",
      "/v0/profiles/12345678123442348234123456789abc/users?page%5Blimit%5D=3",
      "/v0/profiles/12345678123442348234123456789abc/users/4?include=groups",
    ]);
  });

  test("creates a user in the selected profile", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { type: "users", id: "4" } }), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = { email: "verdi@example.org", first_name: "Giuseppe" };

    await expect(client.users.create(request, { headers: { "X-Test": "user" } }))
      .resolves.toMatchObject({ data: { type: "users", id: "4" } });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/users",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          "X-Test": "user",
        }),
        body: JSON.stringify(request),
      }),
    );
  });
});
