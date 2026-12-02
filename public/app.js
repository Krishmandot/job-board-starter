const jobList = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const search = document.getElementById("search");

let savedIds = [];

async function request(url, options) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error);
  }
  return data;
}

function jobText(job) {
  const pay = job.stipend.toLocaleString("en-IN");
  return job.title + " at " + job.company + ", " + job.location + ". Rs " + pay + " a month.";
}

function makeButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

async function saveJob(id) {
  try {
    await request("/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: id }),
    });
  } catch (err) {
    alert(err.message);
  }
  await refresh();
}

async function removeJob(id) {
  try {
    await request("/api/saved/" + encodeURIComponent(id), { method: "DELETE" });
  } catch (err) {
    alert(err.message);
  }
  await refresh();
}

async function showSaved() {
  const saved = await request("/api/saved");
  savedIds = saved.map((job) => job.id);
  savedList.innerHTML = "";

  if (saved.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No saved jobs yet.";
    savedList.append(item);
    return;
  }

  for (const job of saved) {
    const item = document.createElement("li");
    item.append(jobText(job) + " ");
    item.append(makeButton("Remove", () => removeJob(job.id)));
    savedList.append(item);
  }
}

async function showJobs() {
  const jobs = await request("/api/jobs?q=" + encodeURIComponent(search.value));
  jobList.innerHTML = "";

  for (const job of jobs) {
    const item = document.createElement("li");
    item.append(jobText(job) + " ");
    const button = makeButton("Save", () => saveJob(job.id));
    if (savedIds.includes(job.id)) {
      button.textContent = "Saved";
      button.disabled = true;
    }
    item.append(button);
    jobList.append(item);
  }
}

async function refresh() {
  await showSaved();
  await showJobs();
}

search.addEventListener("input", showJobs);
refresh();
