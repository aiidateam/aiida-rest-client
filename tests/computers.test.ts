import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient computers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("routes computer read endpoints", async () => {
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

    await client.computers.schema();
    await client.computers.schema({ which: "write" });
    await client.computers.projections();
    await client.computers.list({ page: { limit: 2 } });
    await client.computers.get("computer-uuid", ["user"]);
    await client.computers.metadata("computer-uuid", ["parent"]);

    expect(requestUrls).toEqual([
      "/v0/profiles/12345678123442348234123456789abc/computers/schema",
      "/v0/profiles/12345678123442348234123456789abc/computers/schema?which=write",
      "/v0/profiles/12345678123442348234123456789abc/computers/projections",
      "/v0/profiles/12345678123442348234123456789abc/computers?page%5Blimit%5D=2",
      "/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid?include=user",
      "/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid/metadata?include=parent",
    ]);
  });

  test("creates a computer in the selected profile", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { type: "computers", id: "123", attributes: { label: "local" } },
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
    const computer = {
      label: "local",
      hostname: "localhost",
      transport_type: "core.local",
      scheduler_type: "core.direct",
    };

    await expect(client.computers.create(computer)).resolves.toMatchObject({
      data: { id: "123", attributes: { label: "local" } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/computers",
      expect.objectContaining({ method: "POST", body: JSON.stringify(computer) }),
    );
  });

  test("retrieves default-user computer configuration without authentication parameters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            type: "computer-configuration",
            id: "computer-uuid",
            attributes: { configured: true, enabled: false },
          },
        }),
        { status: 200, headers: { "content-type": "application/vnd.api+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await expect(client.computers.configuration("computer-uuid")).resolves.toMatchObject({
      data: { attributes: { configured: true, enabled: false } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid/configuration",
      expect.objectContaining({ method: "GET" }),
    );
  });

  test("configures a computer using the JSON:API resource contract", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            type: "computer-configuration",
            id: "computer-uuid",
            attributes: { configured: true, enabled: true },
          },
        }),
        { status: 200, headers: { "content-type": "application/vnd.api+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const options = { use_login_shell: false, safe_interval: 2, proxy_command: "custom-proxy example.test" };

    await expect(client.computers.configure("computer-uuid", options)).resolves.toMatchObject({
      data: { attributes: { configured: true, enabled: true } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid/configuration",
      expect.objectContaining({
        method: "PATCH",
        headers: expect.objectContaining({ "Content-Type": "application/vnd.api+json" }),
        body: JSON.stringify({
          data: { type: "computer-configuration", id: "computer-uuid", attributes: options },
        }),
      }),
    );
  });

  test.each([false, true])("sends the %s configuration presence precondition", async (expectedConfigured) => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            type: "computer-configuration",
            id: "computer-uuid",
            attributes: { configured: true, enabled: true },
          },
        }),
        { status: 200, headers: { "content-type": "application/vnd.api+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    await client.computers.configure("computer-uuid", { username: "alice" }, {
      expectedConfigured,
      headers: { "X-Test": "present" },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/computers/computer-uuid/configuration"),
      expect.objectContaining({
        headers: expect.objectContaining({ "X-Test": "present" }),
        body: JSON.stringify({
          data: {
            type: "computer-configuration",
            id: "computer-uuid",
            attributes: { username: "alice" },
            meta: { expected_configured: expectedConfigured },
          },
        }),
      }),
    );
  });

  test("runs Computer diagnostics using the configured profile", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            type: "computer-test",
            id: "computer-uuid",
            attributes: {
              status: "completed",
              checks: [{ name: "scheduler", status: "failed" }],
              cleanup: "complete",
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/vnd.api+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await expect(client.computers.test("computer-uuid", { timeout: 75_000 })).resolves.toMatchObject({
      data: { attributes: { checks: [{ name: "scheduler", status: "failed" }] } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid/test",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
