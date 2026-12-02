import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";
import { listSaved, removeSaved, saveJob, readSavedIds, SavedError } from "../lib/saved.js";
import { loadJobs } from "../lib/jobs.js";

let folder;
let savedFile;
let server;
let base;

async function startServer() {
  server = createApp({ savedFile });
  await new Promise((resolve) => server.listen(0, resolve));
  base = "http://localhost:" + server.address().port;
}

async function stopServer() {
  await new Promise((resolve) => server.close(resolve));
}

function postJob(jobId) {
  return fetch(base + "/api/saved", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId }),
  });
}

async function getSavedIds() {
  const res = await fetch(base + "/api/saved");
  const jobs = await res.json();
  return jobs.map((job) => job.id);
}

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "saved-"));
  savedFile = join(folder, "saved.json");
  await startServer();
});

afterEach(async () => {
  await stopServer();
  await rm(folder, { recursive: true, force: true });
});

test("the saved list starts empty", async () => {
  const res = await fetch(base + "/api/saved");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});

test("saving a job adds it to the list", async () => {
  const res = await postJob("j2");
  assert.equal(res.status, 200);
  const job = await res.json();
  assert.equal(job.id, "j2");
  assert.deepEqual(await getSavedIds(), ["j2"]);
});

test("saving the same job twice keeps one copy", async () => {
  await postJob("j1");
  await postJob("j1");
  await postJob("j3");
  assert.deepEqual(await getSavedIds(), ["j1", "j3"]);
});

test("an unknown job id gives a 404 and saves nothing", async () => {
  const res = await postJob("nope");
  assert.equal(res.status, 404);
  const data = await res.json();
  assert.match(data.error, /nope/);
  assert.deepEqual(await readSavedIds(savedFile), []);
});

test("a missing jobId or bad JSON gives a 400", async () => {
  const noId = await postJob(undefined);
  assert.equal(noId.status, 400);
  const badJson = await fetch(base + "/api/saved", { method: "POST", body: "{oops" });
  assert.equal(badJson.status, 400);
  const res = await fetch(base + "/api/saved");
  assert.equal(res.status, 200);
});

test("removing a job takes it off the list", async () => {
  await postJob("j1");
  await postJob("j2");
  const res = await fetch(base + "/api/saved/j1", { method: "DELETE" });
  assert.equal(res.status, 200);
  assert.deepEqual(await getSavedIds(), ["j2"]);
});

test("removing a job that is not saved gives a 404", async () => {
  const res = await fetch(base + "/api/saved/j1", { method: "DELETE" });
  assert.equal(res.status, 404);
});

test("saved jobs are still there after a restart", async () => {
  await postJob("j4");
  await stopServer();
  await startServer();
  assert.deepEqual(await getSavedIds(), ["j4"]);
  const text = await readFile(savedFile, "utf8");
  assert.deepEqual(JSON.parse(text), ["j4"]);
});

test("a broken saved file is treated as empty", async () => {
  await writeFile(savedFile, "not json");
  assert.deepEqual(await readSavedIds(savedFile), []);
  const jobs = await loadJobs();
  await saveJob(jobs, "j1", savedFile);
  const saved = await listSaved(jobs, savedFile);
  assert.deepEqual(saved.map((job) => job.id), ["j1"]);
});

test("saveJob throws a SavedError with a status for an unknown id", async () => {
  const jobs = await loadJobs();
  await assert.rejects(
    () => saveJob(jobs, "zzz", savedFile),
    (err) => err instanceof SavedError && err.status === 404
  );
});

test("removeSaved returns false when the job was not saved", async () => {
  assert.equal(await removeSaved("j1", savedFile), false);
});
