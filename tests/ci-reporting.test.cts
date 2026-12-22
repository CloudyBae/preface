const fs: typeof import("node:fs") = require("node:fs");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const childProcess: typeof import("node:child_process") = require("node:child_process");
const { test }: typeof import("node:test") = require("node:test");
const assert: typeof import("node:assert/strict") = require("node:assert/strict");

const reporter = path.resolve(__dirname, "../scripts/complete-tests.mts");
const passingWitness = "completed case mentions skip and todo";
const passingCase = `const { test } = require("node:test"); test("${passingWitness}", () => {});`;

function runFixture(source?: string) {
  const directory = fs.mkdtempDisposableSync(path.join(os.tmpdir(), "preface-ci-reporting-"));
  try {
    if (source !== undefined) {
      fs.writeFileSync(path.join(directory.path, "case.test.cts"), source);
    }
    return childProcess.spawnSync(process.execPath, [
      "--test",
      "--test-reporter=spec",
      "--test-reporter-destination=stdout",
      `--test-reporter=${reporter}`,
      "--test-reporter-destination=stderr",
    ], { cwd: directory.path, env: {}, encoding: "utf8", timeout: 10_000 });
  } finally {
    directory.remove();
  }
}

function assertCompleted(result: ReturnType<typeof runFixture>, expectedCode: number, witness?: string) {
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.signal ?? "", "", result.stderr + result.stdout);
  assert.equal(result.status, expectedCode, result.stderr + result.stdout);
  if (witness) {
    assert.ok(result.stdout.includes(witness), result.stdout);
  }
}

void test("Node test CLI fails incomplete runs and accepts complete discovery", () => {
  assertCompleted(runFixture(passingCase), 0, passingWitness);
  assertCompleted(runFixture(`${passingCase} test("skipped case", { skip: true }, () => {});`), 1, passingWitness);
  assertCompleted(runFixture(`${passingCase} test("todo case", { todo: true }, () => {});`), 1, passingWitness);
  assertCompleted(runFixture(), 1);
});
