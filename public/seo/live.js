// Extras for the search pages: table sorting, the plant filter, the chart
// crosshair and the newsletter form. The pages are complete without it.

// Click a column heading to sort. Cells may carry a raw value in data-sort.
(function () {
  function valueOf(row, index) {
    var cell = row.cells[index];
    var raw = cell.hasAttribute("data-sort") ? cell.getAttribute("data-sort") : cell.textContent.trim();
    if (raw === "" || raw === "—") return null;
    return isNaN(raw) ? raw.toLowerCase() : Number(raw);
  }
  document.querySelectorAll("table[data-sortable]").forEach(function (table) {
    var heads = table.tHead.rows[0].cells;
    Array.prototype.forEach.call(heads, function (th, index) {
      if (th.hasAttribute("data-nosort")) return;
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = th.textContent;
      th.textContent = "";
      th.appendChild(button);
      button.addEventListener("click", function () {
        var first = th.classList.contains("num") ? "descending" : "ascending";
        var other = first === "descending" ? "ascending" : "descending";
        var next = th.getAttribute("aria-sort") === first ? other : first;
        Array.prototype.forEach.call(heads, function (h) { h.removeAttribute("aria-sort"); });
        th.setAttribute("aria-sort", next);
        var sign = next === "ascending" ? 1 : -1;
        var body = table.tBodies[0];
        Array.prototype.slice.call(body.rows)
          .map(function (row) { return { row: row, value: valueOf(row, index) }; })
          .sort(function (a, b) {
            if (a.value === null || b.value === null) return (a.value === null) - (b.value === null);
            return a.value < b.value ? -sign : a.value > b.value ? sign : 0;
          })
          .forEach(function (item) { body.appendChild(item.row); });
      });
    });
  });
})();

// Type to narrow a table: <div data-filter="table-id" hidden>.
(function () {
  document.querySelectorAll("[data-filter]").forEach(function (box) {
    var table = document.getElementById(box.getAttribute("data-filter"));
    var input = box.querySelector("input");
    var note = box.querySelector("[role=status]");
    if (!table) return;
    box.hidden = false;
    input.addEventListener("input", function () {
      var query = input.value.trim().toLowerCase();
      var shown = 0;
      Array.prototype.forEach.call(table.tBodies[0].rows, function (row) {
        row.hidden = query !== "" && row.textContent.toLowerCase().indexOf(query) === -1;
        if (!row.hidden) shown += 1;
      });
      note.textContent = query ? shown + (shown === 1 ? " reactor" : " reactors") : "";
    });
  });
})();

// Chart readout: follows the pointer, or the arrow keys when focused.
(function () {
  document.querySelectorAll("[data-chart]").forEach(function (chart) {
    var data = JSON.parse(chart.getAttribute("data-chart"));
    var svg = chart.querySelector("svg");
    var rule = document.createElement("i");
    var tip = document.createElement("div");
    var value = document.createElement("b");
    var when = document.createElement("span");
    var current = data.dates.length - 1;
    rule.className = "crosshair";
    tip.className = "tip";
    tip.setAttribute("aria-live", "polite");
    tip.appendChild(value);
    tip.appendChild(when);
    chart.appendChild(rule);
    chart.appendChild(tip);
    function show(index) {
      current = Math.max(0, Math.min(data.dates.length - 1, index));
      var box = svg.getBoundingClientRect();
      var x = (data.left + (current + 0.5) * data.step) / data.width * box.width;
      var v = data.values[current];
      value.textContent = v === null ? "No reading" : v + data.suffix;
      when.textContent = new Date(data.dates[current] + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
      chart.classList.add("is-on");
      var offset = box.left - chart.getBoundingClientRect().left;
      rule.style.left = offset + x + "px";
      tip.style.left = offset + Math.max(0, Math.min(box.width - tip.offsetWidth, x - tip.offsetWidth / 2)) + "px";
    }
    function hide() { chart.classList.remove("is-on"); }
    function track(event) {
      var box = svg.getBoundingClientRect();
      show(Math.floor(((event.clientX - box.left) / box.width * data.width - data.left) / data.step));
    }
    chart.addEventListener("pointermove", track);
    chart.addEventListener("pointerdown", track);
    chart.addEventListener("pointerleave", hide);
    chart.addEventListener("focus", function () { if (!chart.classList.contains("is-on")) show(current); });
    chart.addEventListener("blur", hide);
    chart.addEventListener("keydown", function (event) {
      var move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!move) return;
      event.preventDefault();
      show(current + move);
    });
  });
})();

// Newsletter sign-up forms. One sign-up settles every form on the page: the
// one used says what to do next, the others go away.
(function () {
  var KEY = "np-newsletter-subscribed";
  var forms = Array.prototype.slice.call(document.querySelectorAll("[data-signup]"));
  if (!forms.length) return;

  function remember(on) {
    try {
      if (on) window.localStorage.setItem(KEY, "1");
      else window.localStorage.removeItem(KEY);
    } catch { /* private mode */ }
  }
  function show(form, text, kind) {
    var msg = form.querySelector(".signup-msg");
    msg.textContent = text;
    msg.className = "signup-msg " + kind;
    if (kind === "err") form.elements.email.setAttribute("aria-invalid", "true");
    else form.elements.email.removeAttribute("aria-invalid");
  }
  function startOver(focusForm) {
    remember(false);
    forms.forEach(function (form) {
      form.querySelector(".signup-row").hidden = false;
      form.querySelector("button[type=submit]").disabled = false;
      form.elements.email.value = "";
      show(form, "", "");
      var block = form.closest("[data-signup-block]");
      if (block) block.hidden = false;
    });
    focusForm.elements.email.focus();
  }
  // Swaps a form for a note, with a way back from a mistyped address.
  function settle(form, text, again) {
    form.querySelector(".signup-row").hidden = true;
    show(form, text + " ", "ok");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "link";
    button.textContent = again;
    button.addEventListener("click", function () { startOver(form); });
    form.querySelector(".signup-msg").appendChild(button);
  }
  function settleOthers(used) {
    forms.forEach(function (form) {
      if (form === used) return;
      var block = form.closest("[data-signup-block]");
      if (block) block.hidden = true;
      else settle(form, "You signed up on this device. Never got the confirmation email?", "Sign up again");
    });
  }

  var already = false;
  try { already = window.localStorage.getItem(KEY) === "1"; } catch { /* private mode */ }
  if (already) settleOthers(null);

  forms.forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var button = form.querySelector("button[type=submit]");
      if (button.disabled) return;
      var email = form.elements.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        show(form, "Please enter a valid email address.", "err");
        form.elements.email.focus();
        return;
      }
      button.disabled = true;
      show(form, "", "");
      var attribution = window.npAttribution ? window.npAttribution(form.getAttribute("data-signup")) : null;
      fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, website: form.elements.website.value, attribution: attribution }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            return res.ok ? "" : data.error || "Something went wrong. Please try again.";
          });
        }, function () { return "Could not connect. Please try again."; })
        .then(function (error) {
          button.disabled = false;
          if (error) {
            show(form, error, "err");
            return;
          }
          remember(true);
          settle(form, "One more step: we sent a link to " + email + ". Click it and your first briefing arrives on Sunday. If it isn't there in a minute, check spam.", "Use a different email");
          settleOthers(form);
        });
    });
  });
})();
