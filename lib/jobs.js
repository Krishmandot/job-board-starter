import { readFile } from "node:fs/promises";

export async function loadJobs(path = new URL("../jobs.json", import.meta.url)) {
  const text = await readFile(path, "utf8");
  return JSON.parse(text);
}

export function searchJobs(jobs, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return jobs;
  return jobs.filter((job) => {
    const fields = [job.title, job.company, job.location];
    return fields.some((field) => String(field).toLowerCase().includes(q));
  });
}

export function findJob(jobs, id) {
  return jobs.find((job) => job.id === id) ?? null;
}
