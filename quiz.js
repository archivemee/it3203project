"use strict";

// Keep the key in quiz order. Checkbox questions require an exact match.
const answerKey = [
  {
    "answer": "GET",
    "why": "GET asks the server for a representation."
  },
  {
    "answer": "304",
    "why": "A 304 tells the browser it can reuse its stored representation."
  },
  {
    "answer": "Content-Type",
    "why": "Content-Type describes the media type of the content."
  },
  {
    "answer": "201 Created",
    "why": "A 201 response reports that one or more resources were created."
  },
  {
    "answer": "Fragment",
    "why": "The fragment is interpreted by the client."
  },
  {
    "answer": "QUIC over UDP",
    "why": "HTTP/3 maps HTTP onto QUIC, which runs over UDP."
  },
  {
    "answer": "Interleaving frames from multiple streams on one connection",
    "why": "HTTP/2 allows frames from separate streams to share one TCP connection."
  },
  {
    "answer": "200 OK with the new representation",
    "why": "When the ETag differs, the server sends the updated representation with a successful 200 response."
  },
  {
    "answer": [
      "ETag",
      "If-None-Match"
    ],
    "why": "The response supplies ETag and the conditional request sends it in If-None-Match."
  },
  {
    "answer": [
      "Confidentiality",
      "Integrity",
      "Server authentication"
    ],
    "why": "HTTPS protects the connection through confidentiality, integrity, and server authentication."
  }
];
const limit = 600000;
const passScore = 7;
const byId = (id) => document.getElementById(id);
const form = byId("quiz-form");
let started, interval, active, warned;
const format = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function tick() {
  // Compute time from a deadline so a background tab cannot pause the quiz.
  const left = Math.max(0, limit - (Date.now() - started));
  byId("countdown").textContent = format(Math.ceil(left / 1000));
  if (left <= 60000 && left > 0 && !warned) {
    warned = true;
    byId("time-alert").textContent = "One minute or less remains.";
  }
  if (left === 0) finish(true);
}

function finish(expired) {
  if (!active) return;
  active = false;
  clearInterval(interval);
  const elapsed = expired ? 600 : Math.min(600, Math.floor((Date.now() - started) / 1000));
  const data = new FormData(form);
  let score = 0;
  const list = byId("result-list");
  list.replaceChildren();

  answerKey.forEach(({ answer, why }, index) => {
    const name = `q${index + 1}`;
    const selected = data.getAll(name);
    const correct = Array.isArray(answer)
      ? answer.length === selected.length && answer.every((item) => selected.includes(item))
      : (selected[0] || "").trim().toLowerCase() === answer.toLowerCase();
    const points = Number(correct);
    score += points;
    const item = document.createElement("li");
    item.className = correct ? "is-correct" : "is-incorrect";
    const label = document.createElement("strong");
    label.textContent = `${correct ? "Correct" : "Incorrect"} · ${points}/1`;
    const detail = document.createElement("p");
    detail.textContent = `Your answer: ${selected.join(", ").trim() || "Unanswered"}. Correct answer: ${[].concat(answer).join(", ")}. ${why}`;
    item.append(label, detail);
    list.append(item);
  });

  const summary = byId("result-summary");
  summary.className = score >= passScore ? "is-correct" : "is-incorrect";
  summary.textContent = `${score >= passScore ? "Pass" : "Fail"} · ${score}/10 · Time spent: ${format(elapsed)}${expired ? " · Time expired" : ""}`;
  form.hidden = true;
  byId("quiz-clock").hidden = true;
  byId("quiz-results").hidden = false;
  byId("result-title").focus();
}

byId("quiz-start").addEventListener("click", () => {
  byId("quiz-intro").hidden = true;
  form.hidden = false;
  byId("quiz-clock").hidden = false;
  started = Date.now();
  active = true;
  warned = false;
  tick();
  interval = setInterval(tick, 250);
  form.querySelector("input").focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  finish(Date.now() - started >= limit);
});

// Return to the start screen with no answers, feedback, or previous timing data.
byId("quiz-reset").addEventListener("click", () => {
  form.reset();
  byId("result-list").replaceChildren();
  byId("result-summary").textContent = "";
  byId("result-summary").className = "";
  byId("time-alert").textContent = "";
  byId("countdown").textContent = "10:00";
  started = undefined;
  byId("quiz-results").hidden = true;
  byId("quiz-intro").hidden = false;
  byId("quiz-start").focus();
});

// Mobile browsers may suspend timers. Recheck the deadline when the page returns.
document.addEventListener("visibilitychange", () => {
  if (active && !document.hidden) tick();
});
window.addEventListener("pageshow", () => {
  if (active) tick();
});
