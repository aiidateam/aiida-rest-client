import type { CodeDuplicateRequest, CodesClient } from "../src/types/index.js";

declare const codes: CodesClient;

const request: CodeDuplicateRequest = {
  label: "copy",
  description: "description",
  default_calc_job_plugin: null,
  prepend_text: "",
  append_text: "",
  use_double_quotes: false,
  with_mpi: null,
  wrap_cmdline_params: true,
  computer: "computer-uuid",
  filepath_executable: "/bin/true",
  engine_command: "run {image_name}",
  image_name: "image",
  hide_original: true,
};
codes.duplicate(1, request);
codes.exportSetup("code-uuid");
// @ts-expect-error A duplicate requires a label.
codes.duplicate(1, {});
// @ts-expect-error Only the server's nullable fields accept null.
codes.duplicate(1, { label: "copy", description: null });
// @ts-expect-error Unknown overrides are not accepted.
codes.duplicate(1, { label: "copy", extra: true });
