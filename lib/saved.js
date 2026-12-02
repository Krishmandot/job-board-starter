import { readFile, writeFile } from "node:fs/promises";
import { findJob } from "./jobs.js";

export const SAVED_FILE = new URL("../saved.json", import.meta.url);

export class SavedError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readSavedIds(file = SAVED_FILE) {
  try {
    const text = await readFile(file, "utf8");
    const ids = JSON.parse(text);
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

async function writeSavedIds(ids, file) {
  await writeFile(file, JSON.stringify(ids, null, 2));
}

export async function listSaved(jobs, file = SAVED_FILE) {
  const ids = await readSavedIds(file);
  const saved = [];
  for (const id of ids) {
    const job = findJob(jobs, id);
    if (job) saved.push(job);
  }
  return saved;
}

export async function saveJob(jobs, jobId, file = SAVED_FILE) {
  if (typeof jobId !== "string" || jobId === "") {
    throw new SavedError(400, "jobId is required");
  }
  const job = findJob(jobs, jobId);
  if (!job) {
    throw new SavedError(404, "Unknown job id: " + jobId);
  }
  const ids = await readSavedIds(file);
  if (!ids.includes(jobId)) {
    ids.push(jobId);
    await writeSavedIds(ids, file);
  }
  return job;
}

export async function removeSaved(jobId, file = SAVED_FILE) {
  const ids = await readSavedIds(file);
  if (!ids.includes(jobId)) return false;
  const left = ids.filter((id) => id !== jobId);
  await writeSavedIds(left, file);
  return true;
}
