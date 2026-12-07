import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("AiidaRestClient processes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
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
      "https://api.example.org/v0/processes",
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
      "/v0/processes/process-uuid/status",
      "/v0/processes/process-uuid/children",
      "/v0/processes/process-uuid/paused",
      "/v0/processes/process-uuid/report",
      "/v0/processes/calculations/calcjob-uuid/output",
      "/v0/processes/process-uuid/play",
      "/v0/processes/process-uuid/pause",
      "/v0/processes/process-uuid/kill",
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
