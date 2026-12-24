import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient, JsonApiError } from "../src";

describe("AiidaRestClient codes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("requests an InstalledCode executable check", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            type: "installed-code-test",
            id: "code-uuid",
            attributes: { status: "skipped", reason: "relative_path" },
          },
        }),
        { headers: { "content-type": "application/vnd.api+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    await expect(
      client.codes.test("code-uuid", { timeout: 75_000 }),
    ).resolves.toMatchObject({
      data: { attributes: { status: "skipped", reason: "relative_path" } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/codes/code-uuid/test",
      expect.objectContaining({ method: "POST" }),
    );
  });

  test.each([
    ["application/yaml", "label: portable\n"],
    ["application/zip", "portable zip content"],
  ])("downloads Code setup with content type %s", async (contentType, body) => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(body, { headers: { "content-type": contentType } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    const result = await client.codes.exportSetup(12, { headers: { "X-Test": "export" } });
    expect(result.type).toBe(contentType);
    expect(await result.text()).toBe(body);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/codes/12/export",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ "X-Test": "export" }),
      }),
    );
  });

  test("duplicates a Code with overrides and handles visibility operations", async () => {
    const fetchMock = vi.fn().mockImplementation((input: string) => {
      if (input.endsWith("/duplicate")) {
        return new Response(
          JSON.stringify({ data: { type: "nodes", id: "24", attributes: { label: "copy" } } }),
          { headers: { "content-type": "application/vnd.api+json" } },
        );
      }
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const request = {
      label: "copy",
      computer: 5,
      with_mpi: null,
      default_calc_job_plugin: null,
      hide_original: true,
    };
    const options = { headers: { "X-Test": "write" } };
    const base = "https://api.example.org/v0/profiles/12345678123442348234123456789abc/codes/code-uuid";

    await expect(client.codes.duplicate("code-uuid", request, options)).resolves.toMatchObject({
      data: { type: "nodes", id: "24", attributes: { label: "copy" } },
    });
    await expect(client.codes.hide("code-uuid", options)).resolves.toBeUndefined();
    await expect(client.codes.reveal("code-uuid", options)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(1, `${base}/duplicate`, expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ "Content-Type": "application/json", "X-Test": "write" }),
      body: JSON.stringify(request),
    }));
    for (const [index, operation] of [[2, "hide"], [3, "reveal"]] as const) {
      expect(fetchMock).toHaveBeenNthCalledWith(index, `${base}/${operation}`, expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "X-Test": "write" }),
      }));
    }
  });

  test.each(["duplicate", "exportSetup"] as const)(
    "propagates JSON:API errors from %s",
    async (operation) => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(
        JSON.stringify({ errors: [{ detail: "Code unavailable" }] }),
        { status: 409, headers: { "content-type": "application/vnd.api+json" } },
      )));
      const client = createAiidaRestClient({
        profileUuid: "12345678123442348234123456789abc",
        baseUrl: "https://api.example.org",
      });
      const result = operation === "duplicate"
        ? client.codes.duplicate(12, { label: "copy" })
        : client.codes.exportSetup(12);
      await expect(result).rejects.toMatchObject({
        statusCode: 409,
        message: "Code unavailable",
      } satisfies Partial<JsonApiError>);
    },
  );

  test.each(["exportSetup", "duplicate", "hide", "reveal"] as const)(
    "%s forwards caller cancellation",
    async (operation) => {
      const fetchMock = vi.fn().mockImplementation((_input: string, init: RequestInit) => {
        expect(init.signal?.aborted).toBe(true);
        return Promise.reject(init.signal?.reason);
      });
      vi.stubGlobal("fetch", fetchMock);
      const client = createAiidaRestClient({
        profileUuid: "12345678123442348234123456789abc",
        baseUrl: "https://api.example.org",
      });
      const controller = new AbortController();
      const reason = new Error("cancelled");
      controller.abort(reason);
      const options = { signal: controller.signal };
      const result = operation === "duplicate"
        ? client.codes.duplicate(12, { label: "copy" }, options)
        : client.codes[operation](12, options);
      await expect(result).rejects.toBe(reason);
      expect(fetchMock).toHaveBeenCalledOnce();
    },
  );
});
