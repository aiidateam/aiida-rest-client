import { expectTypeOf, test } from "vitest";

import type { ServerClient } from "../src/types/index.js";

test("server info exposes the API profile and read-only state", () => {
  type Info = Awaited<ReturnType<ServerClient["info"]>>;

  expectTypeOf<Info["profile_name"]>().toEqualTypeOf<string | null>();
  expectTypeOf<Info["profile_uuid"]>().toEqualTypeOf<string | null>();
  expectTypeOf<Info["profile_scoped"]>().toEqualTypeOf<boolean | undefined>();
  expectTypeOf<Info["read_only"]>().toEqualTypeOf<boolean>();
});
