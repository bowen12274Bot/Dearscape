import { execFileSync, spawn } from "node:child_process";
import { mkdir, open, writeFile } from "node:fs/promises";
import { createServer } from "vite";

const dir = "test-results/candidate";
await mkdir(dir, { recursive: true });
const sha = execFileSync("git", ["rev-parse","HEAD"], { encoding:"utf8" }).trim();
const suites = ["build","build:qa","test:release","test:contract","test:routes","test:recipient",
  "test:browser","test:entrance","test:pages","test:mail","test:3d","test:cycle","test:visual"];
const server = await createServer({ server: { host:"127.0.0.1", port:0 } });
await server.listen();
const env = { ...process.env, PREVIEW_URL:"http://127.0.0.1:" + server.httpServer.address().port + "/" };
const results = [];
try {
  for (const suite of suites) {
    const file = suite.replaceAll(":","-") + ".log";
    const log = await open(dir + "/" + file, "w");
    const started = Date.now();
    console.log("RUN", suite);
    try {
      const child = spawn(process.execPath, [process.env.npm_execpath,"run",suite], { env, stdio:["ignore",log.fd,log.fd] });
      const exit = await new Promise((resolve,reject) => {
        child.once("error",reject);
        child.once("close",code=>resolve(code ?? 1));
      });
      results.push({suite, exit, seconds:(Date.now()-started)/1000, file});
      console.log(exit ? "FAIL" : "PASS", suite);
    } finally { await log.close(); }
    await writeFile(dir+"/results.json", JSON.stringify({ sha, node:process.version, results }, null, 2));
  }
  process.exitCode = Number(results.some(r=>r.exit !== 0));
} finally {
  await server.close();
}
