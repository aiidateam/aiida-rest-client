import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient processes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("downloads a process dump as a Blob with request options", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("raw process ZIP", {
        headers: { "content-type": "application/zip" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });

    const blob = await client.processes.dump(42, {
      timeout: 4_200,
      headers: { "X-Request-ID": "process-dump" },
    });

    expect(blob).toBeInstanceOf(Blob);
    expect(await blob.text()).toBe("raw process ZIP");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/processes/42/dump",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Accept: "*/*",
          "X-Request-ID": "process-dump",
        }),
      }),
    );
  });

  test("preserves JSON:API validation errors from process dumps", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            errors: [
              { title: "InvalidOperation", detail: "Process is still running" },
            ],
          }),
          {
            status: 422,
            headers: { "content-type": "application/vnd.api+json" },
          },
        ),
      ),
    );
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    await expect(client.processes.dump("process-uuid")).rejects.toMatchObject({
      name: "JsonApiError",
      statusCode: 422,
      message: "Process is still running",
    });
  });

  test("forwards caller cancellation to process dump requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            const signal = init?.signal;
            if (!signal) throw new Error("Missing download request signal");
            signal.addEventListener("abort", () => reject(signal.reason), {
              once: true,
            });
          }),
      ),
    );
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
    });
    const controller = new AbortController();
    const request = client.processes.dump("process-uuid", {
      signal: controller.signal,
    });
    const error = new DOMException("Caller cancelled", "AbortError");
    controller.abort(error);
    await expect(request).rejects.toBe(error);
  });

  test("creates a process through the JSON:API endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "process-uuid",
            type: "nodes",
            attributes: {},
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
    const requestOptions = {
      timeout: 4_200,
      headers: { "X-Request-ID": "submit-workflow" },
    };

    await expect(
      client.processes.submit(
        {
          entryPoint: "aiida.workflows:aiidalab_qe.app",
          label: "Relax silicon",
          description: "Test submission",
          inputs: { "structure.uuid": "structure-uuid" },
        },
        requestOptions,
      ),
    ).resolves.toMatchObject({ data: { id: "process-uuid" } });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/processes",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-Request-ID": "submit-workflow",
        }),
        body: JSON.stringify({
          label: "Relax silicon",
          entry_point: "aiida.workflows:aiidalab_qe.app",
          inputs: {
            "structure.uuid": "structure-uuid",
            metadata: {
              label: "Relax silicon",
              description: "Test submission",
            },
          },
        }),
      }),
    );
  });

  test("uses process-scoped routes for inspection, output, and control", async () => {
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Response(
          JSON.stringify({
            data: {
              id: "process-uuid",
              type: "process-status",
              attributes: {},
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

    await client.processes.status("process-uuid");
    await client.processes.children("process-uuid", {
      page: { limit: 25, offset: 50 },
    });
    await client.processes.paused("process-uuid", { limit: 10, offset: 5 });
    await client.processes.report("process-uuid");
    await client.processes.calculationOutput("calcjob-uuid", {
      path: "pw.out",
      offset: 128,
      limit: 4096,
    });
    await client.processes.play("process-uuid");
    await client.processes.pause("process-uuid");
    await client.processes.kill("process-uuid", true);

    const requests = fetchMock.mock.calls.map(([input, init]) => ({
      url: new URL(String(input)),
      method: (init as RequestInit).method,
    }));
    expect(requests.map(({ url }) => url.pathname)).toEqual([
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/status",
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/children",
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/paused",
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/report",
      "/v0/profiles/12345678123442348234123456789abc/processes/calculations/calcjob-uuid/output",
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/play",
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/pause",
      "/v0/profiles/12345678123442348234123456789abc/processes/process-uuid/kill",
    ]);
    expect(requests[1].url.searchParams.get("page[limit]")).toBe("25");
    expect(requests[1].url.searchParams.get("page[offset]")).toBe("50");
    expect(requests[2].url.searchParams.get("offset")).toBe("5");
    expect(requests[4].url.searchParams.get("path")).toBe("pw.out");
    expect(requests[4].url.searchParams.get("offset")).toBe("128");
    expect(requests[4].url.searchParams.get("limit")).toBe("4096");
    expect(requests[7].url.searchParams.get("force")).toBe("true");
    expect(requests.map(({ method }) => method)).toEqual([
      "GET",
      "GET",
      "GET",
      "GET",
      "GET",
      "POST",
      "POST",
      "POST",
    ]);
  });
});
