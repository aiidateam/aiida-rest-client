import { afterEach, describe, expect, test, vi } from "vitest";

import { HttpClient } from "../src/http";
import { JsonApiError } from "../src/jsonapi";

describe("HttpClient", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("constructs the request URL and parses JSON", async () => {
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

    const http = new HttpClient({
      baseUrl: "https://api.example.org",
      apiPrefix: "/v0",
    });

    const result = await http.requestJson<{
      running: boolean;
      num_workers: number;
    }>("/daemon/status", {
      method: "GET",
    });

    expect(result).toEqual({
      running: true,
      num_workers: 2,
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/daemon/status",
      expect.objectContaining({
        method: "GET",
      }),
    );
  });

  test("throws JsonApiError for JSON:API error responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            errors: [
              {
                status: "500",
                title: "DaemonException",
                detail: "The daemon is not running.",
              },
            ],
          }),
          {
            status: 500,
            headers: {
              "content-type": "application/json",
            },
          },
        ),
      ),
    );

    const http = new HttpClient({
      baseUrl: "https://api.example.org",
      apiPrefix: "/v0",
    });

    const promise = http.requestJson("/daemon/stop", {
      method: "POST",
    });

    await expect(promise).rejects.toBeInstanceOf(JsonApiError);
    await expect(promise).rejects.toMatchObject({
      statusCode: 500,
      message: "The daemon is not running.",
    });
  });

  test("forwards request options", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          "content-type": "application/json",
        },
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const http = new HttpClient({
      baseUrl: "https://api.example.org",
      apiPrefix: "/v0",
    });

    await http.requestJson("/resource", {
      method: "POST",
      headers: {
        "x-test-header": "test-value",
      },
      body: JSON.stringify({
        value: 1,
      }),
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/resource",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          value: 1,
        }),
      }),
    );
  });

  test("applies per-request timeout and merges request headers", async () => {
    vi.useFakeTimers();
    let requestSignal: AbortSignal | undefined;
    const fetchMock = vi.fn().mockImplementation(
      (_input: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          requestSignal = init?.signal ?? undefined;
          requestSignal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const http = new HttpClient({
      baseUrl: "https://api.example.org",
      timeout: 10,
      headers: {
        "X-Client": "client-default",
        "X-Shared": "client-default",
      },
    });
    const request = http.requestJson(
      "/resource",
      {
        method: "GET",
        headers: { "X-Method": "method-header" },
      },
      {
        timeout: 50,
        headers: {
          "X-Request": "request-header",
          "X-Shared": "request-override",
        },
      },
    );
    const result = request.catch((error: unknown) => error);

    await vi.advanceTimersByTimeAsync(10);
    expect(requestSignal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(40);
    await expect(result).resolves.toMatchObject({
      statusCode: 408,
      message: "Request timed out.",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/resource",
      expect.objectContaining({
        headers: {
          Accept: "application/json",
          "X-Client": "client-default",
          "X-Shared": "request-override",
          "X-Request": "request-header",
          "X-Method": "method-header",
        },
      }),
    );
  });

  test("uses the client timeout when a request does not override it", async () => {
    vi.useFakeTimers();
    let requestSignal: AbortSignal | undefined;
    const fetchMock = vi.fn().mockImplementation(
      (_input: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          requestSignal = init?.signal ?? undefined;
          requestSignal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const http = new HttpClient({
      baseUrl: "https://api.example.org",
      timeout: 25,
    });

    const request = http
      .requestJson("/resource", { method: "GET" })
      .catch((error: unknown) => error);

    await vi.advanceTimersByTimeAsync(25);
    await expect(request).resolves.toMatchObject({
      statusCode: 408,
      message: "Request timed out.",
    });
    expect(requestSignal?.aborted).toBe(true);
  });

  test("applies request options to blob requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("contents", {
        status: 200,
        headers: { "content-type": "application/octet-stream" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const http = new HttpClient({
      baseUrl: "https://api.example.org",
      headers: { "X-Client": "client-default" },
    });

    await expect(
      http.requestBlob(
        "/nodes/uuid/repo/contents",
        { method: "GET" },
        { timeout: 1_000, headers: { "X-Request": "blob-download" } },
      ),
    ).resolves.toBeInstanceOf(Blob);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.org/v0/nodes/uuid/repo/contents",
      expect.objectContaining({
        headers: {
          Accept: "*/*",
          "X-Client": "client-default",
          "X-Request": "blob-download",
        },
      }),
    );
  });

  test("returns successful JSON responses as blobs without consuming the body", async () => {
    const body = JSON.stringify({ values: [1, 2, 3] });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(body, {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    const http = new HttpClient({ baseUrl: "https://api.example.org" });

    const blob = await http.requestBlob("/nodes/uuid/download?format=json");

    expect(await blob.text()).toBe(body);
  });

  test("parses JSON API errors from failed blob requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            errors: [
              {
                status: "404",
                title: "Not Found",
                detail: "The node export is unavailable.",
              },
            ],
          }),
          {
            status: 404,
            headers: { "content-type": "application/vnd.api+json" },
          },
        ),
      ),
    );
    const http = new HttpClient({ baseUrl: "https://api.example.org" });

    await expect(http.requestBlob("/nodes/uuid/download?format=json")).rejects
      .toMatchObject({
        statusCode: 404,
        message: "The node export is unavailable.",
      });
  });

  test.each(["json", "blob"] as const)(
    "propagates caller cancellation for %s requests",
    async (responseType) => {
      const controller = new AbortController();
      const fetchMock = vi.fn().mockImplementation(
        (_input: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            const signal = init?.signal;
            signal?.addEventListener(
              "abort",
              () => reject(signal.reason),
              { once: true },
            );
          }),
      );
      vi.stubGlobal("fetch", fetchMock);
      const http = new HttpClient({ baseUrl: "https://api.example.org" });
      const requestOptions = { signal: controller.signal };
      const request =
        responseType === "json"
          ? http.requestJson("/resource", { method: "GET" }, requestOptions)
          : http.requestBlob("/resource", { method: "GET" }, requestOptions);
      const result = request.catch((error: unknown) => error);

      controller.abort(new DOMException("Caller cancelled", "AbortError"));

      const error = await result;
      expect(error).toMatchObject({
        name: "AbortError",
        message: "Caller cancelled",
      });
      expect(error).not.toBeInstanceOf(JsonApiError);
    },
  );

  test.each(["json", "blob"] as const)(
    "uses the client signal for %s requests, including when already aborted",
    async (responseType) => {
      const controller = new AbortController();
      const reason = new DOMException("Client cancelled", "AbortError");
      controller.abort(reason);
      vi.stubGlobal("fetch", vi.fn().mockImplementation(
        (_input: string, init?: RequestInit) =>
          init?.signal?.aborted
            ? Promise.reject(init.signal.reason)
            : Promise.resolve(new Response("{}", {
                headers: { "content-type": "application/json" },
              })),
      ));
      const http = new HttpClient({
        baseUrl: "https://api.example.org",
        signal: controller.signal,
      });

      const request = responseType === "json"
        ? http.requestJson("/resource")
        : http.requestBlob("/resource");
      await expect(request).rejects.toBe(reason);
    },
  );

  test.each(["json", "blob"] as const)(
    "lets the request signal override the client signal for %s requests",
    async (responseType) => {
      const clientController = new AbortController();
      const requestController = new AbortController();
      clientController.abort(new DOMException("Client cancelled", "AbortError"));
      let forwardedSignal: AbortSignal | undefined;
      vi.stubGlobal("fetch", vi.fn().mockImplementation(
        (_input: string, init?: RequestInit) => {
          forwardedSignal = init?.signal ?? undefined;
          if (forwardedSignal?.aborted) return Promise.reject(forwardedSignal.reason);
          return Promise.resolve(new Response("{}", {
            headers: { "content-type": "application/json" },
          }));
        },
      ));
      const http = new HttpClient({
        baseUrl: "https://api.example.org",
        signal: clientController.signal,
      });
      const requestOptions = { signal: requestController.signal };

      const request = responseType === "json"
        ? http.requestJson("/resource", undefined, requestOptions)
        : http.requestBlob("/resource", undefined, requestOptions);
      await expect(request).resolves.toBeDefined();
      expect(forwardedSignal?.aborted).toBe(false);
    },
  );

  test.each(["json", "blob"] as const)(
    "forwards in-flight client cancellation for %s requests",
    async (responseType) => {
      const controller = new AbortController();
      const reason = new DOMException("Client cancelled", "AbortError");
      let forwardedSignal: AbortSignal | undefined;
      let rejectFetch: ((error: Error) => void) | undefined;
      vi.stubGlobal("fetch", vi.fn().mockImplementation(
        (_input: string, init?: RequestInit) => {
          forwardedSignal = init?.signal ?? undefined;
          return new Promise<Response>((_resolve, reject) => {
            rejectFetch = reject;
            forwardedSignal?.addEventListener(
              "abort",
              () => reject(forwardedSignal?.reason),
              { once: true },
            );
          });
        },
      ));
      const http = new HttpClient({
        baseUrl: "https://api.example.org",
        signal: controller.signal,
      });
      const request = responseType === "json"
        ? http.requestJson("/resource")
        : http.requestBlob("/resource");
      const result = request.catch((error: unknown) => error);

      controller.abort(reason);
      if (!forwardedSignal?.aborted) {
        rejectFetch?.(new Error("Client cancellation was not forwarded"));
      }
      await expect(result).resolves.toBe(reason);
    },
  );

  test.each(["json", "blob"] as const)(
    "removes the shared client signal listener after %s requests",
    async (responseType) => {
      const controller = new AbortController();
      const addListener = vi.spyOn(controller.signal, "addEventListener");
      const removeListener = vi.spyOn(controller.signal, "removeEventListener");
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", {
        headers: { "content-type": "application/json" },
      })));
      const http = new HttpClient({
        baseUrl: "https://api.example.org",
        signal: controller.signal,
      });

      if (responseType === "json") {
        await http.requestJson("/resource");
      } else {
        await http.requestBlob("/resource");
      }

      const listener = addListener.mock.calls[0]?.[1];
      expect(listener).toBeDefined();
      expect(removeListener).toHaveBeenCalledWith("abort", listener);
    },
  );
});
