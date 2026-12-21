import { afterEach, describe, expect, test, vi } from "vitest";

import { createAiidaRestClient } from "../src";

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
});
