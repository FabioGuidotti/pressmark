"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const main = document.querySelector("main");
  const mobile = matchMedia("(max-width: 980px), (max-height: 500px)");
  const storageKey = "pressmark.local.v2";
  const removalKey = "pressmark.removal.v1:" + location.pathname;
  const labels = { review: "In review", approved: "Approved", changes: "Changes requested" };
  const steps = [50, 75, 100, 125, 150, 200, 250, 300, 400];
  const pad = n => String(n).padStart(2, "0");
  const code = job => job.id + "  /  V" + pad(job.version);
  const jobs = Artwork.jobs;

  let records, selected = 0, visible = [], history = [];
  let scale = 100, marks = true, messageTimer;
  let failure = "", sessionOnly = false;
  let placing = false, activeNote = null;

  function samples() {
    return ["review", "review", "changes", "approved", "review", "approved"].map(state => ({
      state, draft: "", point: null, notes: state === "changes"
        ? [{ text: "Increase the space above the April date by 2 mm.", point: { x: 88, y: 96 } }] : []
    }));
  }

  function announce(text) {
    clearTimeout(messageTimer);
    $("toast").textContent = text;
    messageTimer = setTimeout(() => { $("toast").textContent = ""; }, 2800);
  }

  function storageStatus() {
    $("saveState").textContent = failure ? "Unsaved" : sessionOnly ? "Session only" : "Saved locally";
    $("saveState").classList.toggle("session", !!failure || sessionOnly);
    $("warning").hidden = !failure;
    $("warning").querySelector("span").textContent = failure === "read"
      ? "Could not read saved proofs. Retry or review samples in this session only."
      : "Changes are in memory. Retry saving or keep them for this session only.";
    $("inspector").inert = $("restore").disabled = failure === "read";
  }

  function validPoint(point) {
    return point === null || (point && [point.x, point.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100));
  }

  function validNote(note) {
    return note && typeof note.text === "string" && note.text.length <= 600 && validPoint(note.point);
  }

  // Only the most recent removal can cross a reload, in this tab and against the same list.
  function rememberRemoval() {
    const last = history.at(-1);
    try {
      sessionStorage.removeItem(removalKey);
      if (last?.removed) {
        sessionStorage.setItem(removalKey, JSON.stringify({
          ...last, remaining: records[last.selected].notes
        }));
      }
    } catch {
      // In-memory Undo still works when tab storage is unavailable.
    }
  }

  function recallRemoval() {
    try {
      const entry = JSON.parse(sessionStorage.getItem(removalKey));
      if (!entry) return;
      const { selected, removed, remaining } = entry;
      const record = records[selected];
      if (Number.isInteger(selected) && record?.state === "review" &&
          Number.isInteger(removed?.index) && removed.index >= 0 && removed.index <= record.notes.length &&
          validNote(removed.note) && JSON.stringify(record.notes) === JSON.stringify(remaining)) {
        history.push({ selected, removed });
      }
    } catch {
      // Invalid or unavailable tab storage must never block loading the proofs.
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      const data = raw === null ? samples() : JSON.parse(raw);
      if (!Array.isArray(data) || data.length !== jobs.length || !data.every(r =>
        Object.hasOwn(labels, r.state) && typeof r.draft === "string" && r.draft.length <= 600 &&
        validPoint(r.point) && Array.isArray(r.notes) && r.notes.every(validNote)
      )) throw new Error("Invalid proof records");
      records = data;
      if (raw !== null) recallRemoval();
      if (!history.length) rememberRemoval();
      failure = "";
    } catch {
      failure = "read";
      records = samples();
    }
    storageStatus();
  }

  function save(committed = false) {
    if (sessionOnly || failure === "read") return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      if (committed || failure === "write") rememberRemoval();
      failure = "";
    } catch {
      failure = "write";
    }
    storageStatus();
  }

  $("retry").onclick = () => {
    if (failure === "read") { load(); render(); }
    else save();
    announce(failure ? "Storage still unavailable" : "Local storage available");
  };
  $("session").onclick = () => {
    failure = "";
    sessionOnly = true;
    storageStatus();
    announce("Edits will last until you reload or close this tab.");
  };

  function findProofs() {
    const term = $("query").value.toLowerCase().trim();
    const filter = $("status").value;
    return jobs.map((_, i) => i).filter(i => {
      const job = jobs[i];
      const haystack = [job.name, code(job), job.edition, job.type, job.stock, ...job.inks.map(ink => ink[0])];
      return (!filter || labels[records[i].state] === filter) &&
        haystack.join(" ").toLowerCase().includes(term);
    });
  }

  function renderQueue() {
    $("count").textContent = visible.length;
    $("clear").hidden = !$("status").value && !$("query").value;
    $("clear").querySelector("span").textContent = $("status").value || "Clear search";
    $("list").replaceChildren();
    for (const i of visible) {
      const job = jobs[i], state = records[i].state;
      const item = document.createElement("button");
      item.className = "job";
      item.setAttribute("aria-current", String(i === selected));
      item.dataset.job = i;
      item.innerHTML = Artwork.svg(job, false, true) +
        `<span><strong>${job.name}</strong><span class="id">${code(job)}</span>
        <span class="status ${state}">${labels[state]}</span></span>`;
      item.onclick = () => {
        selectProof(i);
        if ($("mobileQueue").open) $("mobileQueue").close();
        else currentButton()?.focus({ preventScroll: true });
      };
      $("list").append(item);
    }
    if (!visible.length) {
      $("list").innerHTML = '<p class="noResults">No matching proofs</p>';
    }
  }

  function currentButton() {
    return $("list").querySelector('[aria-current="true"]');
  }

  function renderDetails() {
    const job = jobs[selected], record = records[selected];
    const locked = record.state !== "review";
    $("code").textContent = code(job);
    $("badge").className = "status " + record.state;
    $("badge").textContent = labels[record.state];
    $("title").textContent = job.name;
    $("subtitle").textContent = job.type + " · " + job.edition;
    $("size").textContent = job.size + " × " + job.size * 1.25 + " mm";
    $("stock").textContent = job.stock;
    $("weight").textContent = job.weight + " gsm";
    $("run").textContent = job.run + " copies";
    $("inks").innerHTML = job.inks.map(([name, color]) =>
      `<span><i style="background:${color}"></i>${name}</span>`).join("");
    $("noteCount").textContent = record.notes.length;
    $("entries").replaceChildren();
    record.notes.forEach((note, index) => {
      const entry = document.createElement("li");
      const copy = document.createElement("span");
      if (note.point) {
        const locate = document.createElement("button");
        locate.className = "location";
        locate.dataset.number = pad(index + 1);
        locate.title = "Toggle location on proof";
        locate.setAttribute("aria-label",
          `Toggle location of note ${index + 1}, ${note.point.x}% across, ${note.point.y}% down`);
        locate.setAttribute("aria-pressed", String(activeNote === index));
        locate.onclick = () => {
          activeNote = activeNote === index ? null : index;
          showLocation();
          $("marker")?.scrollIntoView({ block: "center", inline: "center" });
        };
        copy.append(locate);
      }
      copy.append(note.text);
      entry.append(copy);
      if (!locked) {
        const remove = document.createElement("button");
        remove.className = "removeNote";
        remove.title = "Remove note " + (index + 1);
        remove.setAttribute("aria-label", remove.title);
        remove.innerHTML = '<svg aria-hidden="true"><use href="#removeIcon"/></svg>';
        remove.onclick = () => {
          commit("Note removed", () => record.notes.splice(index, 1), {
            removed: { index, note }
          });
          $("undoRemoval").focus();
        };
        entry.append(remove);
      }
      $("entries").append(entry);
    });
    const last = history.at(-1);
    $("removed").hidden = !last?.removed || last.selected !== selected;
    $("noteForm").hidden = locked;
    $("notes").hidden = locked && !record.notes.length;
    $("note").value = record.draft;
    $("add").disabled = !record.draft.trim();
    $("approve").hidden = $("changes").hidden = locked;
    $("reopen").hidden = !locked;
  }

  function fitSheet(center = false) {
    if (!visible.length) return;
    const view = $("viewport"), css = getComputedStyle(view);
    const width = view.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const height = view.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
    const aspect = marks ? 560 / 680 : 480 / 600;
    const w = Math.max(1, Math.min(width, height * aspect)) * scale / 100;
    $("sheet").style.width = w + "px";
    $("sheet").style.height = w / aspect + "px";
    $("scale").textContent = scale + "%";
    setLimits($("out"), $("in"), scale === steps[0], scale === steps.at(-1));
    view.classList.toggle("zoomed", scale > 100);
    if (center) {
      view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2;
      view.scrollTop = (view.scrollHeight - view.clientHeight) / 2;
    }
  }

  function drawSheet() {
    $("sheet").innerHTML = Artwork.svg(jobs[selected], marks);
    const trim = document.createElement("div");
    trim.id = "trim";
    trim.classList.toggle("withMarks", marks);
    $("sheet").append(trim);
    showLocation();
    fitSheet(true);
  }

  // Positions are percentages of the trimmed artwork, independent of sheet size and zoom.
  function marker(point, label) {
    const dot = document.createElement("span");
    dot.id = "marker";
    dot.className = "pinMark";
    dot.style.left = point.x + "%";
    dot.style.top = point.y + "%";
    dot.textContent = label;
    dot.setAttribute("aria-hidden", "true");
    return dot;
  }

  function showLocation() {
    placing = false;
    $("placing").hidden = true;
    $("zoom").hidden = !visible.length;
    const record = records[selected];
    $("pin").querySelector("span").textContent = record.point ? "Remove pin" : "Pin on proof";
    const point = activeNote === null ? record.point : record.notes[activeNote]?.point;
    $("trim").replaceChildren();
    if (point) $("trim").append(marker(point, activeNote === null ? "+" : pad(activeNote + 1)));
    for (const button of $("entries").querySelectorAll(".location")) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.number) - 1 === activeNote));
    }
  }

  function cancelPin() {
    showLocation();
    $("pin").focus();
  }
  $("cancelPin").onclick = cancelPin;
  $("pin").onclick = () => {
    const record = records[selected];
    activeNote = null;
    if (record.point) {
      record.point = null;
      save();
      showLocation();
      return;
    }
    placing = true;
    $("zoom").hidden = true;
    $("placing").hidden = false;
    const target = document.createElement("button");
    target.id = "placement";
    target.setAttribute("aria-describedby", "guide");
    $("trim").replaceChildren(target);
    const clamp = n => Math.min(100, Math.max(0, Math.round(n * 10) / 10));
    const cursor = { x: 50, y: 50 };
    function move(x, y) {
      cursor.x = clamp(x);
      cursor.y = clamp(y);
      target.replaceChildren(marker(cursor, ""));
      target.setAttribute("aria-label", `Pin correction at ${cursor.x}% across, ${cursor.y}% down`);
    }
    function track(e) {
      const bounds = target.getBoundingClientRect();
      move(100 * (e.clientX - bounds.left) / bounds.width, 100 * (e.clientY - bounds.top) / bounds.height);
    }
    target.onpointermove = e => { if (e.pointerType === "mouse") track(e); };
    target.onkeydown = e => {
      const step = e.shiftKey ? 5 : 1;
      const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!delta) return;
      e.preventDefault();
      move(cursor.x + delta[0], cursor.y + delta[1]);
      $("marker").scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    target.onclick = e => {
      if (e.detail) track(e);
      record.point = cursor;
      save();
      showLocation();
      $("note").focus();
      announce("Location pinned to the draft");
    };
    move(50, 50);
    target.focus({ preventScroll: true });
    $("marker").scrollIntoView({ block: "center", inline: "center" });
  };

  function setLimits(back, forward, first, last) {
    const focused = document.activeElement;
    back.disabled = first;
    forward.disabled = last;
    if (focused === back && first && !last) forward.focus();
    if (focused === forward && last && !first) back.focus();
  }

  function render() {
    placing = false;
    activeNote = null;
    $("placing").hidden = true;
    visible = findProofs();
    const empty = visible.length === 0;
    if (!empty && !visible.includes(selected)) {
      selected = visible[0];
      scale = 100;
      $("reviewBody").scrollTop = 0;
    }
    renderQueue();
    main.classList.toggle("empty", empty);
    $("empty").hidden = !empty;
    $("zoom").hidden = $("viewport").hidden = $("inspector").hidden = empty;
    $("marks").disabled = empty;
    $("undo").disabled = !history.length;
    const index = visible.indexOf(selected);
    setLimits($("prev"), $("next"), index <= 0, empty || index === visible.length - 1);
    $("position").textContent = pad(index + 1) + " / " + pad(visible.length);
    if (empty) return;
    renderDetails();
    drawSheet();
  }

  function selectProof(i) {
    if (!visible.includes(i)) return;
    selected = i;
    scale = 100;
    $("reviewBody").scrollTop = 0;
    render();
    currentButton()?.scrollIntoView({ block: "nearest" });
    $("announcement").textContent = jobs[i].name + " · " + labels[records[i].state];
  }

  function clearFilters() {
    $("query").value = $("status").value = "";
    render();
  }

  $("query").oninput = $("status").onchange = render;
  $("clear").onclick = () => { clearFilters(); $("query").focus(); };
  $("resetFilters").onclick = () => { clearFilters(); $("viewport").focus(); };
  $("prev").onclick = () => selectProof(visible[visible.indexOf(selected) - 1]);
  $("next").onclick = () => selectProof(visible[visible.indexOf(selected) + 1]);

  function openQueue() {
    if (mobile.matches && !$("mobileQueue").open) {
      $("mobileQueue").append($("queue"));
      $("mobileQueue").showModal();
      currentButton()?.scrollIntoView({ block: "nearest" });
    }
  }
  $("openQueue").onclick = openQueue;
  $("closeQueue").onclick = () => $("mobileQueue").close();
  $("mobileQueue").onclose = () => main.prepend($("queue"));
  mobile.onchange = () => { if (!mobile.matches) $("mobileQueue").close(); };

  function zoom(step) {
    scale = step === 0 ? 100 : steps[steps.indexOf(scale) + step] ?? scale;
    fitSheet(true);
  }
  $("out").onclick = () => zoom(-1);
  $("in").onclick = () => zoom(1);
  $("fit").onclick = () => zoom(0);
  $("marks").onclick = () => {
    marks = !marks;
    $("marks").setAttribute("aria-pressed", String(marks));
    drawSheet();
  };
  $("expand").onclick = () => {
    const expanded = main.classList.toggle("expanded");
    $("expand").querySelector("use").setAttribute("href", expanded ? "#shrinkIcon" : "#expandIcon");
    const title = expanded ? "Exit expanded preview" : "Expand preview";
    $("expand").title = title;
    $("expand").setAttribute("aria-label", title);
    $("expand").focus({ preventScroll: true });
    fitSheet(true);
  };

  const viewport = $("viewport");
  let drag;
  viewport.onpointerdown = e => {
    if (placing || e.pointerType !== "mouse" || e.button !== 0 || scale <= 100) return;
    e.preventDefault();
    drag = { x: e.clientX + viewport.scrollLeft, y: e.clientY + viewport.scrollTop };
    viewport.setPointerCapture(e.pointerId);
    viewport.classList.add("dragging");
  };
  viewport.onpointermove = e => {
    if (!drag) return;
    viewport.scrollLeft = drag.x - e.clientX;
    viewport.scrollTop = drag.y - e.clientY;
  };
  viewport.onlostpointercapture = () => {
    drag = null;
    viewport.classList.remove("dragging");
  };
  new ResizeObserver(() => fitSheet()).observe(viewport);

  // Drafts follow each proof. Undo tracks committed edits, including a sample reset.
  function commit(message, edit, { reset = false, removed = null } = {}) {
    if (failure === "read") return;
    history.push(removed ? { selected, removed } : {
      selected, reset, before: structuredClone(reset ? records : records[selected])
    });
    if (history.length > 40) history.shift();
    edit();
    save(true);
    render();
    announce(message);
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    if (previous.removed) {
      const { index, note } = previous.removed;
      records[previous.selected].notes.splice(index, 0, note);
    } else {
      const snapshots = previous.reset ? previous.before : { [previous.selected]: previous.before };
      // Check every affected proof before changing anything, including the history stack.
      for (const [i, before] of Object.entries(snapshots)) {
        const { draft, point } = records[i];
        if ((draft || point) && (before.draft || before.point || before.state !== "review")) {
          ask("Undo paused for " + jobs[i].name,
            "Undo would replace or hide the current draft or pin. Nothing has changed. " +
            "You can keep the draft and pin and remove a saved note separately. To retry Undo, " +
            "copy any text you want to keep, then clear the field and choose Remove pin if a pin is set.",
            "Review draft", () => {
              if (main.classList.contains("expanded")) $("expand").click();
              selected = Number(i);
              clearFilters();
              $("note").focus();
            });
          return;
        }
      }
      for (const [i, before] of Object.entries(snapshots)) {
        const { draft, point } = records[i];
        records[i] = draft || point ? { ...before, draft, point } : before;
      }
    }
    history.pop();
    selected = previous.selected;
    save(true);
    clearFilters();
    if (previous.removed && !main.classList.contains("expanded")) {
      $("entries").querySelectorAll(".removeNote")[previous.removed.index].focus();
    } else if (document.activeElement === document.body ||
      (document.activeElement === $("undo") && $("undo").disabled)) {
      (main.classList.contains("expanded") ? viewport : $("title")).focus();
    }
    announce(previous.removed ? "Note restored" : "Last edit undone");
  }
  $("undo").onclick = $("undoRemoval").onclick = undo;

  function ask(title, explanation, action, callback) {
    $("question").textContent = title;
    $("explain").textContent = explanation;
    $("accept").textContent = action;
    $("confirm").returnValue = "";
    $("confirm").setAttribute("aria-labelledby", "question");
    $("confirm").setAttribute("aria-describedby", "explain");
    $("confirm").onclose = () => {
      if ($("confirm").returnValue === "yes") callback();
    };
    $("confirm").showModal();
  }

  $("restore").onclick = () => ask("Restore sample proofs?",
    "Reset all six proofs, including notes and drafts. You can undo this until you reload or close the tab.",
    "Restore", () => commit("Sample proofs restored", () => {
      records = samples();
      selected = 0;
      scale = 100;
      $("query").value = $("status").value = "";
    }, { reset: true }));

  $("note").oninput = () => {
    records[selected].draft = $("note").value;
    $("add").disabled = !$("note").value.trim();
    save();
  };

  function addDraft(record) {
    if (record.draft.trim()) record.notes.push({ text: record.draft.trim(), point: record.point });
    record.draft = "";
    record.point = null;
  }

  $("noteForm").onsubmit = e => {
    e.preventDefault();
    if (!$("note").value.trim()) return;
    commit("Correction added", () => addDraft(records[selected]));
    activeNote = records[selected].notes.length - 1;
    showLocation();
    $("note").focus();
  };

  function decide(next) {
    const record = records[selected], name = jobs[selected].name;
    const hasDraft = !!record.draft.trim();
    if (record.point && !hasDraft) {
      $("note").focus();
      announce("Describe the pinned correction or remove the pin.");
      return;
    }
    if (next === "changes" && !hasDraft && !record.notes.length) {
      $("note").focus();
      announce("Describe a correction before requesting changes.");
      return;
    }
    const approve = next === "approved";
    const title = approve ? "Approve " + name + "?" : "Request changes to " + name + "?";
    const detail = (hasDraft ? "Your draft will be added to the notes. " : "") +
      (approve && (hasDraft || record.notes.length) ? "Check that all corrections are resolved. " : "") +
      "This decision stays in this browser.";
    ask(title, detail, approve ? "Approve proof" : "Request changes", () => {
      commit(name + " · " + labels[next], () => {
        addDraft(record);
        record.state = next;
      });
      if (visible.length) $("title").focus({ preventScroll: true });
      else $("resetFilters").focus();
    });
  }
  $("title").tabIndex = -1;
  $("approve").onclick = () => decide("approved");
  $("changes").onclick = () => decide("changes");
  $("reopen").onclick = () => {
    commit(jobs[selected].name + " reopened", () => { records[selected].state = "review"; });
    if (visible.length) $("title").focus({ preventScroll: true });
    else $("resetFilters").focus();
  };
  $("help").onclick = () => $("shortcuts").showModal();

  document.addEventListener("keydown", e => {
    if (e.isComposing || e.altKey || document.querySelector("dialog[open]")) return;
    const key = e.key.toLowerCase();
    if (placing) {
      if (key === "escape") cancelPin();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      if (e.target === $("note") && key === "enter") {
        e.preventDefault();
        $("add").click();
      } else if (key === "z" && !e.shiftKey && !e.target.matches("textarea, input, select")) {
        e.preventDefault();
        $("undo").click();
      }
      return;
    }
    if (e.target.matches("textarea, input, select")) {
      if (key === "escape") e.target.blur();
      return;
    }
    const expanded = main.classList.contains("expanded");
    if (key === "/") {
      e.preventDefault();
      if (expanded) $("expand").click();
      openQueue();
      $("query").focus();
    } else if (key === "escape" && expanded) $("expand").click();
    else if (key === "n" && visible.length && failure !== "read" && records[selected].state === "review") {
      if (expanded) $("expand").click();
      $("note").focus();
    } else {
      if (e.target === viewport && scale > 100 && key.startsWith("arrow")) return;
      const target = { arrowleft: "prev", arrowright: "next", "-": "out", "+": "in",
        "=": "in", "0": "fit", m: "marks", f: "expand", "?": "help" }[key];
      if (target) {
        e.preventDefault();
        const fromList = e.target.closest(".job");
        $(target).click();
        if (fromList && key.startsWith("arrow")) currentButton()?.focus();
      }
    }
  });

  load();
  $("app").hidden = false;
  render();
  $("boot").hidden = true;
})();
