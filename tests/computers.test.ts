import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient, JsonApiError } from "../src";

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
      "/v0/computers/schema",
      "/v0/computers/schema?which=write",
      "/v0/computers/projections",
      "/v0/profiles/12345678123442348234123456789abc/computers?page%5Blimit%5D=2",
      "/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid?include=user",
      "/v0/profiles/12345678123442348234123456789abc/computers/computer-uuid/metadata?include=parent",
    ]);
  });

  test("creates a computer in the selected profile", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            type: "computers",
            id: "123",
            attributes: { label: "local", uuid: "computer-uuid" },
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
    const computer = {
      label: "local",
      hostname: "localhost",
      transport_type: "core.local",
      scheduler_type: "core.direct",
    };

    const result = await client.computers.create(computer);
    expect(result.data.id).toBe("123");
    expect(result.data.attributes?.uuid).toBe("computer-uuid");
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

  test("manages computer setup, configuration availability, and deletion", async () => {
    const fetchMock = vi.fn().mockImplementation((input: string, init: RequestInit) => {
      if (input.endsWith("/export/setup")) {
        return new Response("label: local\n", {
          headers: { "content-type": "application/yaml" },
        });
      }
      if (input.includes("/enable") || input.includes("/disable") || init.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify({ data: { type: "computers", id: "copy" } }), {
        headers: { "content-type": "application/vnd.api+json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const base = "https://api.example.org/v0/profiles/12345678123442348234123456789abc/computers/12";
    const duplicate = { label: "copy", work_dir: "/scratch", mpiprocs_per_machine: null };
    const update = { description: "updated" };

    expect(await (await client.computers.exportSetup(12)).text()).toBe("label: local\n");
    await expect(client.computers.enable(12)).resolves.toBeUndefined();
    await expect(client.computers.disable(12, 4, { headers: { "X-Test": "set" } })).resolves.toBeUndefined();
    await expect(client.computers.duplicate(12, duplicate)).resolves.toMatchObject({ data: { id: "copy" } });
    await client.computers.update(12, update);
    await expect(client.computers.delete(12)).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenNthCalledWith(1, `${base}/export/setup`, expect.objectContaining({ method: "GET" }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${base}/enable`, expect.objectContaining({ method: "POST" }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, `${base}/disable?user=4`, expect.objectContaining({
      method: "POST", headers: expect.objectContaining({ "X-Test": "set" }),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(4, `${base}/duplicate`, expect.objectContaining({
      method: "POST", headers: expect.objectContaining({ "Content-Type": "application/json" }), body: JSON.stringify(duplicate),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(5, base, expect.objectContaining({
      method: "PATCH", body: JSON.stringify(update),
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(6, base, expect.objectContaining({ method: "DELETE" }));
  });

  test("propagates a computer deletion conflict", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ errors: [{ detail: "Computer has associated nodes" }] }),
      { status: 409, headers: { "content-type": "application/vnd.api+json" } },
    )));
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    await expect(client.computers.delete(12)).rejects.toBeInstanceOf(JsonApiError);
  });
});
