import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

describe("QueryBuilderClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("posts a QueryBuilder dictionary to the configured endpoint", async () => {
    const response = {
      jsonapi: { version: "1.1" },
      data: {
        id: "qb-result",
        type: "qb-results",
        attributes: { query_id: "qb-result", results: [] },
      },
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(response), {
        status: 200,
        headers: { "content-type": "application/vnd.api+json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createAiidaRestClient({
      profileUuid: "12345678123442348234123456789abc",
      baseUrl: "https://api.example.org",
      apiPrefix: "/v0",
    });
    const query = {
      path: [
        {
          entity_type: "data.core.structure.StructureData.",
          orm_base: "node",
          tag: "structure",
        },
      ],
      filters: { structure: { pk: 42 } },
      project: { structure: ["uuid", "pk"] },
      project_map: {},
      limit: 20,
      offset: 0,
      distinct: true,
    };

    await expect(
      client.queryBuilder.execute(query, { full: true }),
    ).resolves.toEqual(response);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/profiles/12345678123442348234123456789abc/querybuilder?full=true",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        body: JSON.stringify(query),
      }),
    );
  });
});
