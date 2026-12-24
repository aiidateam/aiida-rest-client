import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "vitest";

test("the built package and its types resolve in a native Node ESM consumer", () => {
  const project = process.cwd();
  const directory = mkdtempSync(join(tmpdir(), "aiida-rest-client-"));
  const packageDir = join(directory, "node_modules", "aiida-rest-client");
  const tsc = join(project, "node_modules", "typescript", "bin", "tsc");

  try {
    mkdirSync(packageDir, { recursive: true });
    copyFileSync(join(project, "package.json"), join(packageDir, "package.json"));
    execFileSync(
      process.execPath,
      [tsc, "-p", join(project, "tsconfig.json"), "--outDir", join(packageDir, "dist")],
      { timeout: 20_000 },
    );

    writeFileSync(join(directory, "package.json"), '{"type":"module"}');
    execFileSync(
      process.execPath,
      ["--input-type=module", "-e", `
        import { createAiidaRestClient, JsonApiError } from "aiida-rest-client";
        import "aiida-rest-client/types";
        if (typeof createAiidaRestClient !== "function" || typeof JsonApiError !== "function") {
          throw new Error("Missing exports");
        }
      `],
      { cwd: directory, timeout: 20_000 },
    );

    writeFileSync(join(directory, "consumer.ts"), `
      import { createAiidaRestClient } from "aiida-rest-client";
      import type { AiidaRestClient, CodeDuplicateRequest } from "aiida-rest-client/types";
      const client: AiidaRestClient = createAiidaRestClient({ baseUrl: "http://localhost" });
      const code: CodeDuplicateRequest = { label: "copy" };
      void client;
      void code;
    `);
    execFileSync(
      process.execPath,
      [
        tsc, "--noEmit", "--module", "NodeNext", "--moduleResolution", "NodeNext",
        "--target", "ES2023", join(directory, "consumer.ts"),
      ],
      { cwd: directory, timeout: 20_000 },
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);
