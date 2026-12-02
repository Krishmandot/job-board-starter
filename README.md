# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Your task

See the work sample brief on insiderOne: add saved jobs (save, list, remove),
with tests, and add a short section to this README about what you built.

## What I built: saved jobs

Each job has a Save button. Under the job list there is a Saved jobs list with a Remove button on each one.

API:

- `POST /api/saved` with `{ "jobId": "j2" }` saves a job. Saving it again does nothing new.
- `GET /api/saved` lists the saved jobs.
- `DELETE /api/saved/:jobId` removes one.
- Errors come back as `{ "error": "..." }`. A missing id or bad JSON gives 400. An unknown job id, or removing a job that is not saved, gives 404.

Saved ids are written to `saved.json` so they stay after a reload or restart. You can use `SAVED_FILE=/path/file.json` to keep the file somewhere else.

Run the app with `npm start` and the tests with `npm test`. The new tests are in `test/saved.test.js`. They use a temporary file, so they do not change your real saved list.

One decision: I only store the job ids, not a copy of each job. The list is built from `jobs.json` each time, so a saved job always shows its current details. The downside is that if a job is removed from `jobs.json` it just disappears from the saved list.

Next I would handle two saves at the same time (they could overwrite each other), show errors on the page instead of an alert, and add a filter to show only saved jobs.

## Tools used

I used an AI assistant to help write the code and the tests. I ran the tests and the app and checked the results myself.
