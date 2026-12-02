import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadJobs, searchJobs } from "./lib/jobs.js";
import { SAVED_FILE, SavedError, listSaved, removeSaved, saveJob } from "./lib/saved.js";

const PORT = Number(process.env.PORT ?? 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
  }
  if (text === "") return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new SavedError(400, "Body must be valid JSON");
  }
}

export function createApp({ savedFile = process.env.SAVED_FILE ?? SAVED_FILE } = {}) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const path = url.pathname;

      if (req.method === "GET" && path === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }

      if (req.method === "GET" && path === "/api/saved") {
        const jobs = await loadJobs();
        return sendJson(res, 200, await listSaved(jobs, savedFile));
      }

      if (req.method === "POST" && path === "/api/saved") {
        const body = await readBody(req);
        const jobs = await loadJobs();
        return sendJson(res, 200, await saveJob(jobs, body.jobId, savedFile));
      }

      if (req.method === "DELETE" && path.startsWith("/api/saved/")) {
        const jobId = decodeURIComponent(path.slice("/api/saved/".length));
        const removed = await removeSaved(jobId, savedFile);
        if (!removed) {
          throw new SavedError(404, "Job is not saved: " + jobId);
        }
        return sendJson(res, 200, { removed: jobId });
      }

      if (req.method === "GET" && (path === "/" || path === "/app.js")) {
        const file = path === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL("./public/" + file, import.meta.url));
        res.writeHead(200, { "content-type": type + "; charset=utf-8" });
        return res.end(body);
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      if (err instanceof SavedError) {
        return sendJson(res, err.status, { error: err.message });
      }
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log("Job board on http://localhost:" + PORT));
}
