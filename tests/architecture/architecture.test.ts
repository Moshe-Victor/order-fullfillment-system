// @vitest-environment node
import { spawnSync } from "node:child_process";
import path from "node:path";

import { expect, test } from "vitest";

const projectRoot = path.resolve(import.meta.dirname, "../..");

interface Violation {
  from: string;
  rule: { name: string };
}

function checkArchitecture(folder: string) {
  const result = spawnSync(
    process.execPath,
    [
      path.join(
        projectRoot,
        "node_modules/dependency-cruiser/bin/dependency-cruiser.mjs",
      ),
      folder,
      "--config",
      ".dependency-cruiser.cjs",
      "--output-type",
      "json",
    ],
    { cwd: projectRoot, encoding: "utf8" },
  );
  if (!result.stdout) throw new Error(result.stderr);

  const { summary } = JSON.parse(result.stdout) as {
    summary: { violations: Violation[]; totalCruised: number };
  };

  return summary;
}

test("imports that break the architecture rules are caught", () => {
  const { violations } = checkArchitecture("tests/architecture/fixtures/src");
  const caught = violations
    .map(({ from, rule }) => `${path.basename(from)}: ${rule.name}`)
    .sort();

  expect(caught).toEqual([
    "imports-application.ts: domain-stays-pure",
    "imports-next.ts: domain-stays-pure",
    "imports-other-module.ts: no-imports-between-modules",
    "imports-react.ts: domain-stays-pure",
    "imports-supabase.ts: application-stays-pure",
    "imports-ui.ts: application-stays-pure",
  ]);
});
