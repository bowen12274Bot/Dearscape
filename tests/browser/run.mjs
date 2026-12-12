import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const suites = ["check.cjs", "check-scroll.cjs", "check-hero.cjs", "recipient.mjs"];
const results = [];
for (const suite of suites) {
  console.log("\nRunning", suite);
  const file = fileURLToPath(new URL(suite, import.meta.url));
  const result = spawnSync(process.execPath, [file], { stdio: "inherit" });
  if (result.error) console.error(result.error);
  results.push([suite, result.status === 0 ? "PASS" : "FAIL (" + (result.signal ?? result.status ?? "launch error") + ")"]);
}
console.table(Object.fromEntries(results));
process.exitCode = results.some(([, status]) => status !== "PASS") ? 1 : 0;
