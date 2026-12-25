const workflows = {
  recruiting: {
    title: "Voice bot scorecards",
    routes: [
      ["Qualified call", ["Registration", "Invite eligible walk-ins via WhatsApp"],
        ["MySQL matching", "Match the interview to an active registration"],
        ["n8n + WhatsApp", "Send the PDF to the manager and log status"]],
      ["Repeat event", ["Inbound call", "Receive the same interview result again"],
        ["MySQL matching", "Find the existing scorecard notification"],
        ["Delivery check", "Skip the duplicate send"]]
    ]
  },
  onboarding: {
    title: "Manager effectiveness",
    routes: [
      ["Onboarding", ["Daily feed", "Match offers and remove withdrawn hires"],
        ["Team introduction", "Trigger welcome and introduction emails"],
        ["Manager check-ins", "Route follow-ups to the current manager"]],
      ["Managers", ["Python snapshots", "Detect a first direct report"],
        ["Enrollment history", "Check eligibility and prevent re-enrollment"],
        ["Manager onboarding", "Start the manager milestone emails"]],
      ["Surveys", ["Eligibility", "Check who qualifies for the survey"],
        ["Milestones", "Schedule onboarding survey reminders"],
        ["Analysis", "Compare completion after changes"]],
      ["1:1s", ["Action triggers", "Create monthly 1:1s for eligible teams"],
        ["Reporting hierarchy", "Summarize direct and indirect reports"],
        ["n8n email", "Email managers an Excel breakdown"]]
    ]
  },
  planning: {
    title: "Workforce budgeting",
    routes: [
      ["Budget roll-up", ["Python ETL", "Combine HR records, positions and plan files"],
        ["Cost model", "Join actual costs with estimates for vacancies"],
        ["Budget reconciliation", "Check team totals against the overall plan"]],
      ["Approval emails", ["Request status", "Find the current stage and its approvers"],
        ["n8n routing", "Send approval emails and reminders"],
        ["Planner updates", "Report each decision without duplicate emails"]]
    ]
  },
  reviews: {
    title: "Performance reviews",
    routes: [
      ["Setup", ["Review cycle", "Prepare competencies and target ratings"],
        ["Goals", "Map goals to participants and cycles"],
        ["Launch checks", "Verify forms and manager assignments"]],
      ["Admin", ["Admin console", "Select report fields for each role"],
        ["Calibration", "Order metrics for the review panel"],
        ["Access", "Check reviewer and HR partner access"]],
      ["Webhook", ["Trigger", "Receive an individual review edit"],
        ["n8n processing", "Refresh one employee packet"],
        ["Reviewer access", "Update the restricted sheet"]],
      ["Batch", ["Trigger", "Start the scheduled overnight refresh"],
        ["n8n processing", "Process batches with retries"],
        ["Reviewer access", "Refresh all restricted packets"]]
    ]
  },
  documents: {
    title: "HR letter delivery",
    routes: [
      ["Scheduled", ["HR data sync", "Check exit records, dates and eligibility"],
        ["Template rules", "Select the letter and generate a PDF"],
        ["Operations report", "Track email status and attachment failures"]],
      ["Email request", ["n8n webhook", "Validate the request and ignore repeats"],
        ["Eligibility check", "Hold unresolved cases for manual review"],
        ["Cleared requests only", "Reply with the PDF in the original thread"]]
    ]
  }
};
const engine = document.querySelector(".engine");
const products = engine.querySelectorAll("[data-product]");
const choices = engine.querySelector(".choices");
const nodes = engine.querySelectorAll(".nodes li");
let product = "planning";
let route = 0;

function playFlow() {
  const flow = workflows[product];
  const [input, ...outputs] = flow.routes[route];
  engine.querySelector("h2").textContent = flow.title;
  engine.querySelector("#product-link").href = `#${product}`;
  products.forEach(button => button.setAttribute("aria-pressed", button.dataset.product === product));
  Array.from(choices.children).forEach((button, i) => {
    button.setAttribute("aria-pressed", i === route);
  });
  nodes.forEach((node, i) => {
    const [label, action] = outputs[i];
    node.querySelector("small").textContent = label;
    node.querySelector("strong").textContent = action;
  });
  engine.querySelector("[role=status]").textContent = [flow.title, input, ...outputs.flat()].join(". ");
  for (const animation of engine.getAnimations({subtree:true})) {
    if (animation instanceof CSSAnimation) {
      animation.currentTime = 0;
      animation.play();
    }
  }
}
function selectProduct(key) {
  product = key;
  route = 0;
  choices.replaceChildren(...workflows[product].routes.map(([name], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.addEventListener("click", () => {
      route = index;
      playFlow();
    });
    return button;
  }));
  playFlow();
}
products.forEach(button => button.addEventListener("click", () => selectProduct(button.dataset.product)));
engine.querySelector("#replay").addEventListener("click", playFlow);
engine.hidden = false;
selectProduct(product);

for (const summary of document.querySelectorAll(".flow summary")) {
  summary.addEventListener("click", () => {
    // Closing a preceding step can move the newly opened heading above the viewport.
    requestAnimationFrame(() => {
      if (summary.parentElement.open && summary.getBoundingClientRect().top < 0) {
        summary.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  });
}

const studio = document.querySelector("#examples");
const dashboard = document.querySelector("#dashboard");
const automation = document.querySelector("#automation");

// Each row is one fictional application. Dates are days in April.
const applications = [
  { applied: 1, screened: 2, interviewed: 3, exited: 7, offered: 8 },
  { applied: 1, screened: 3, interviewed: 5, exited: 14, offered: 15 },
  { applied: 3, screened: 5, interviewed: 7 },
  { applied: 5, screened: 7, interviewed: 9, exited: 13 },
  { applied: 6, screened: 8 },
  { applied: 6, screened: 10 },
  { applied: 7, screened: 11 },
  { applied: 8, screened: 12 },
  { applied: 9, screened: 14 },
  { applied: 10 }, { applied: 11 }, { applied: 12 }, { applied: 14 }
];

function addBar(container, title, limit) {
  const row = document.createElement("div");
  row.className = "bar-row";
  const label = document.createElement("span");
  label.textContent = title;
  const track = document.createElement("span");
  track.className = "track";
  const bar = document.createElement("span");
  track.append(bar);
  const count = document.createElement("strong");
  row.append(label, track, count);
  container.append(row);
  return (amount, caption = amount) => {
    bar.style.width = `${amount / limit * 100}%`;
    count.textContent = caption;
  };
}

const stages = { applied: "Applied", screened: "Screened", interviewed: "Interview", offered: "Offer" };
const funnel = document.querySelector("#funnel");
const waiting = document.querySelector("#waiting");
const counts = Object.keys(stages).map(key => ({
  key, update: addBar(funnel, stages[key], applications.length)
}));
const interviews = applications.filter(row => row.interviewed).map((row, index) => ({
  ...row, update: addBar(waiting, `Case 0${index + 1}`, 10)
}));
const days = dashboard.querySelectorAll("[data-day]");

function report(day) {
  for (const button of days) button.setAttribute("aria-pressed", Number(button.dataset.day) === day);
  for (const { key, update } of counts) {
    const reached = applications.filter(row => row[key] <= day).length;
    update(reached);
  }
  let open = 0;
  for (const row of interviews) {
    const closed = row.exited <= day;
    const age = (closed ? row.exited : day) - row.interviewed;
    row.update(age, `${age}d / ${closed ? "closed" : "open"}`);
    if (!closed) open++;
  }
  document.querySelector("#insight").textContent =
    `${open} ${open === 1 ? "case is" : "cases are"} still open. Case 01 stays at 4 days because it closed on 7 April.`;
}

for (const button of days) button.addEventListener("click", () => report(Number(button.dataset.day)));
report(12);

const steps = automation.querySelectorAll(".route li");
const advance = document.querySelector("#advance");
const trace = document.querySelector("#trace");
let retryAllowed = false;
let sent = false;
let repeats = 0;

function showRun(match, decision, note, nextAction, stopAt) {
  steps[1].querySelector("span").textContent = match;
  steps[2].querySelector("span").textContent = decision;
  steps[3].querySelector("span").textContent = sent ? "1 sent" : "0 sent";
  steps.forEach((step, i) => step.classList.toggle("reached", i <= stopAt));
  trace.textContent = note;
  advance.textContent = nextAction;
}

function reset() {
  retryAllowed = false;
  sent = false;
  repeats = 0;
  showRun("Waiting", "Pending", "One active registration. The first call ends early.",
    "Run first call", 0);
}

advance.addEventListener("click", () => {
  if (sent) {
    repeats++;
    showRun("Same call", "Duplicate", `Replay ${repeats}: the notification ID blocks a duplicate PDF.`,
      "Replay result", 2);
  } else if (!retryAllowed) {
    retryAllowed = true;
    showRun("Call 1 matched", "Incomplete", "The registration is valid. Retry allowed, no PDF sent.",
      "Run qualifying retry", 2);
  } else {
    sent = true;
    showRun("Call 2 matched", "Qualifies", "The retry qualifies. The manager receives one PDF.",
      "Replay result", 3);
  }
});
document.querySelector("#reset").addEventListener("click", reset);
reset();

const switches = studio.querySelectorAll("[data-view]");
function selectView(view) {
  dashboard.hidden = view !== dashboard.id;
  automation.hidden = view !== automation.id;
  for (const button of switches) {
    button.setAttribute("aria-pressed", button.dataset.view === view);
  }
}
for (const control of switches) {
  control.addEventListener("click", () => selectView(control.dataset.view));
}
document.querySelector('nav a[href="#automations"]').addEventListener("click", () => selectView(automation.id));
studio.hidden = false;
