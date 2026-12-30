(function () {
  const KEY = "queueQuiz.v1";
  const $ = (s) => document.querySelector(s);
  const main = $("#main");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const N = QUESTIONS.length;
  const POINTS = 10;

  // ---------- storage ----------
  let memState = null, storageOk = true;
  function load() {
    try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; }
    catch (e) { storageOk = false; return memState; }
  }
  function save() {
    memState = state;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { if (storageOk) { storageOk = false; toast("שימו לב: הדפדפן לא מאפשר שמירה, הנתונים לא יישמרו."); } }
  }
  function clearStorage() { memState = null; try { localStorage.removeItem(KEY); } catch (e) {} }

  let state = load();
  function newState(name) {
    return { studentName: name, startedAt: new Date().toISOString(), currentQuestion: 1, finished: false, answers: {} };
  }

  function toast(msg) {
    $("#toastBody").textContent = msg;
    bootstrap.Toast.getOrCreateInstance($("#toast"), { delay: 3000 }).show();
  }

  // ---------- grading ----------
  const normOut = (s) => String(s).trim().split(/[\s,]+/).filter(Boolean).join(" ");
  const normFill = (s) => String(s).trim().replace(/;$/, "").replace(/\(\s*\)$/, "").trim();
  function grade(q, ans) {
    if (q.type === "choice") return { ok: ans === q.correct };
    if (q.type === "output") return { ok: normOut(ans) === normOut(q.answer) };
    const marks = q.answers.map((c, i) => normFill(ans[i] || "") === c);
    return { ok: marks.every(Boolean), marks };
  }
  const statusOf = (id) => (state.answers[id] ? state.answers[id].status : "none");
  const score = () => QUESTIONS.reduce((s, q) => s + (statusOf(q.id) === "correct" ? POINTS : 0), 0);

  // ---------- header ----------
  function renderHeader() {
    $("#header").hidden = !state;
    if (!state) return;
    $("#studentLabel").textContent = state.studentName;
    const answered = QUESTIONS.filter((q) => ["correct", "wrong"].includes(statusOf(q.id))).length;
    $("#progressText").textContent = `נענו ${answered} מתוך ${N}`;
    $("#progressBar").style.width = (answered / N) * 100 + "%";
    const nav = $("#qNav");
    nav.innerHTML = "";
    QUESTIONS.forEach((q) => {
      const b = document.createElement("button");
      b.textContent = q.id;
      b.className = "s-" + statusOf(q.id) + (!state.finished && state.currentQuestion === q.id ? " current" : "");
      b.setAttribute("aria-label", `שאלה ${q.id}`);
      b.title = `שאלה ${q.id} – ` + TOPICS[q.topic];
      b.onclick = () => goTo(q.id);
      nav.appendChild(b);
    });
  }

  function goTo(id) {
    state.currentQuestion = id;
    state.finished = false;
    save();
    renderQuestion();
  }

  // ---------- login ----------
  function renderLogin() {
    renderHeader();
    const existing = state;
    main.innerHTML = `
      <div class="card card-q mx-auto" style="max-width:560px"><div class="card-body p-4 p-md-5 text-center">
        <div class="display-4 text-primary mb-2"><i class="bi bi-people"></i></div>
        <h1 class="h3 fw-bold">שאלון: תור (Queue) ב-C#</h1>
        <p class="text-muted">10 שאלות: פקודות, מעקב וקידוד. הזינו שם מלא כדי להתחיל.</p>
        <form id="loginForm" novalidate>
          <input id="nameInput" class="form-control form-control-lg text-center mb-1" placeholder="שם מלא" autocomplete="off">
          <div class="text-danger small mb-3" id="nameErr" style="min-height:1.3rem"></div>
          <button class="btn btn-primary btn-lg w-100">התחל שאלון</button>
        </form>
      </div></div>`;
    $("#loginForm").onsubmit = (e) => {
      e.preventDefault();
      const name = $("#nameInput").value.trim().replace(/\s+/g, " ");
      if (name.split(" ").length < 2 || name.length < 5) { $("#nameErr").textContent = "יש להזין שם מלא (שם פרטי ושם משפחה)."; return; }
      state = newState(name); save(); renderQuestion();
    };
    $("#nameInput").focus();
  }

  function renderResume() {
    renderHeader();
    const a = Object.keys(state.answers).length;
    main.innerHTML = `
      <div class="card card-q mx-auto" style="max-width:560px"><div class="card-body p-4 p-md-5 text-center">
        <h1 class="h3 fw-bold">שלום ${esc(state.studentName)}!</h1>
        <p class="text-muted">נמצא שאלון בתהליך (${a} שאלות טופלו).</p>
        <button class="btn btn-primary btn-lg w-100 mb-2" id="btnResume">המשך שאלון</button>
        <button class="btn btn-outline-danger w-100" id="btnNew">התחל שאלון חדש</button>
      </div></div>`;
    $("#btnResume").onclick = () => (state.finished ? renderResults() : renderQuestion());
    $("#btnNew").onclick = restart;
  }

  // ---------- question ----------
  function codeHtml(q, saved, marks) {
    let i = 0;
    return esc(q.code).replace(/\{\{(\d)\}\}/g, (_, n) => {
      const idx = +n - 1;
      const v = saved && saved[idx] ? esc(saved[idx]) : "";
      const cls = marks ? (marks[idx] ? " ok" : " bad") : "";
      return `<input class="blank${cls}" data-i="${idx}" value="${v}" spellcheck="false" autocomplete="off" aria-label="חסר ${n}">`;
    });
  }

  function renderQuestion() {
    renderHeader();
    const q = QUESTIONS[state.currentQuestion - 1];
    const rec = state.answers[q.id];
    const saved = rec ? rec.answer : null;
    let input = "";
    if (q.type === "choice") {
      input = `<div class="d-grid gap-2 my-3" id="opts">` + q.options.map((o, i) =>
        `<label class="option ${saved === i ? "selected" : ""}"><input type="radio" name="opt" value="${i}" ${saved === i ? "checked" : ""}> <span>${o}</span></label>`).join("") + `</div>`;
    } else if (q.type === "output") {
      input = `<pre class="code">${esc(q.code)}</pre>
        <label class="form-label fw-bold">הפלט:</label>
        <input id="outInput" class="form-control form-control-lg" dir="ltr" style="font-family:Consolas,monospace" value="${saved ? esc(saved) : ""}" autocomplete="off" placeholder="לדוגמה: 1 2 3">`;
    } else {
      const marks = rec && rec.status !== "skipped" && saved ? grade(q, saved).marks : null;
      input = `<pre class="code" id="fillCode">${codeHtml(q, saved, marks)}</pre>`;
    }
    const last = q.id === N;
    main.innerHTML = `
      <div class="card card-q"><div class="card-body p-4">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h2 class="h5 fw-bold mb-0">שאלה ${q.id} מתוך ${N}</h2>
          <span class="badge badge-topic rounded-pill px-3 py-2">${TOPICS[q.topic]}</span>
        </div>
        <p class="fs-5 mb-1">${q.text}</p>
        ${input}
        <div id="fb">${rec && ["correct", "wrong"].includes(rec.status) ? feedbackHtml(q, rec) : ""}</div>
        <div class="d-flex flex-wrap gap-2 mt-4">
          <button class="btn btn-primary px-4" id="btnCheck"><i class="bi bi-check2-circle"></i> בדוק תשובה</button>
          <button class="btn btn-outline-warning" id="btnSkip"><i class="bi bi-skip-forward"></i> דלג</button>
          <span class="ms-auto"></span>
          <button class="btn btn-outline-secondary" id="btnPrev" ${q.id === 1 ? "disabled" : ""}><i class="bi bi-arrow-right"></i> הקודמת</button>
          ${last ? `<button class="btn btn-success" id="btnFinish"><i class="bi bi-flag"></i> סיים שאלון</button>`
                 : `<button class="btn btn-outline-secondary" id="btnNext">הבאה <i class="bi bi-arrow-left"></i></button>`}
        </div>
      </div></div>`;

    if (q.type === "choice") {
      document.querySelectorAll("#opts .option").forEach((l) => l.addEventListener("click", () => {
        document.querySelectorAll("#opts .option").forEach((x) => x.classList.remove("selected"));
        l.classList.add("selected");
      }));
    }
    $("#btnCheck").onclick = () => check(q);
    $("#btnSkip").onclick = () => skip(q);
    $("#btnPrev").onclick = () => goTo(q.id - 1);
    if (last) $("#btnFinish").onclick = finish; else $("#btnNext").onclick = () => goTo(q.id + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function readAnswer(q) {
    if (q.type === "choice") { const r = document.querySelector("input[name=opt]:checked"); return r ? +r.value : null; }
    if (q.type === "output") { const v = $("#outInput").value.trim(); return v || null; }
    const vals = [...document.querySelectorAll(".blank")].map((i) => i.value.trim());
    return vals.every((v) => !v) ? null : vals;
  }

  function check(q) {
    const ans = readAnswer(q);
    if (ans === null) { toast("יש להזין תשובה, או ללחוץ על \"דלג\"."); return; }
    const prev = state.answers[q.id];
    const g = grade(q, ans);
    state.answers[q.id] = { status: g.ok ? "correct" : "wrong", answer: ans, attempts: (prev ? prev.attempts : 0) + 1 };
    save();
    if (q.type === "fill") document.querySelectorAll(".blank").forEach((el, i) => { el.classList.remove("ok", "bad"); el.classList.add(g.marks[i] ? "ok" : "bad"); });
    $("#fb").innerHTML = feedbackHtml(q, state.answers[q.id]);
    renderHeader();
    $("#fb").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function skip(q) {
    const prev = state.answers[q.id];
    state.answers[q.id] = { status: "skipped", answer: null, attempts: prev ? prev.attempts : 0 };
    save();
    if (q.id < N) goTo(q.id + 1); else { renderHeader(); toast("השאלה סומנה כדולגה. אפשר לחזור אליה בכל שלב."); renderQuestion(); }
  }

  function correctText(q) {
    if (q.type === "choice") return q.options[q.correct];
    if (q.type === "output") return `<code>${esc(q.answer)}</code>`;
    return q.answers.map((a, i) => `${i + 1} = <code>${esc(a)}</code>`).join(" &nbsp; ");
  }
  function studentText(q, a) {
    if (a === null || a === undefined) return "<span class='text-muted'>לא נענתה</span>";
    if (q.type === "choice") return q.options[a];
    if (q.type === "output") return `<code>${esc(a)}</code>`;
    return a.map((v, i) => `${i + 1} = <code>${esc(v || "—")}</code>`).join(" &nbsp; ");
  }

  function feedbackHtml(q, rec) {
    if (rec.status === "correct")
      return `<div class="feedback ok"><h3 class="h6 text-success fw-bold"><i class="bi bi-emoji-smile"></i> נכון! כל הכבוד</h3>
        <div class="small">${q.explanation}</div></div>`;
    let extra = "";
    if (q.type === "fill") {
      const m = grade(q, rec.answer).marks;
      extra = `<div class="mb-2">חסרים נכונים: ${m.filter(Boolean).length} מתוך ${m.length}</div>`;
    }
    return `<div class="feedback bad"><h3 class="h6 text-danger fw-bold"><i class="bi bi-x-circle"></i> לא מדויק, אפשר לתקן ולבדוק שוב</h3>
      ${extra}<div class="mb-2"><b>התשובה הנכונה:</b> ${correctText(q)}</div>
      <div class="small"><b>הסבר:</b> ${q.explanation}</div></div>`;
  }

  // ---------- finish & results ----------
  function finish() {
    const open = QUESTIONS.filter((q) => !["correct", "wrong"].includes(statusOf(q.id)));
    if (open.length && !confirm(`נותרו ${open.length} שאלות שלא נענו (${open.map((q) => q.id).join(", ")}). לסיים בכל זאת?\nשאלות שלא נענו יקבלו 0 נקודות.`)) return;
    state.finished = true; save(); renderResults();
  }

  const STATUS = { correct: ["נכון", "success"], wrong: ["לא נכון", "danger"], skipped: ["דולגה", "warning"], none: ["לא נענתה", "secondary"] };

  function renderResults() {
    renderHeader();
    const sc = score();
    const color = sc >= 90 ? "#198754" : sc >= 70 ? "#0d6efd" : sc >= 55 ? "#fd7e14" : "#dc3545";
    const msg = sc >= 90 ? "מצוין! שליטה מעולה בתור." : sc >= 70 ? "טוב מאוד, עוד קצת תרגול." : sc >= 55 ? "עובר, כדאי לחזור על החומר." : "כדאי לחזור על החומר ולנסות שוב.";
    const byTopic = Object.keys(TOPICS).map((t) => {
      const qs = QUESTIONS.filter((q) => q.topic === t);
      const ok = qs.filter((q) => statusOf(q.id) === "correct").length;
      return `<div class="col-md-4"><div class="border rounded-3 p-3 text-center bg-white"><div class="text-muted">${TOPICS[t]}</div><div class="h4 mb-0">${ok} / ${qs.length}</div></div></div>`;
    }).join("");

    const rows = QUESTIONS.map((q) => {
      const rec = state.answers[q.id];
      const st = statusOf(q.id);
      return `<tr><td>${q.id}</td><td>${TOPICS[q.topic]}</td><td><span class="badge text-bg-${STATUS[st][1]}">${STATUS[st][0]}</span></td><td>${st === "correct" ? POINTS : 0}</td>
        <td><a href="#" class="small" data-go="${q.id}">חזור לתיקון</a></td></tr>`;
    }).join("");

    const details = QUESTIONS.map((q) => {
      const rec = state.answers[q.id];
      const st = statusOf(q.id);
      const codeBlock = q.code ? `<pre class="code">${q.type === "fill" ? esc(q.code).replace(/\{\{(\d)\}\}/g, "____$1____") : esc(q.code)}</pre>` : "";
      return `<div class="detail ${st}">
        <div class="d-flex justify-content-between"><b>שאלה ${q.id} · ${TOPICS[q.topic]}</b><span class="badge text-bg-${STATUS[st][1]}">${STATUS[st][0]}</span></div>
        <div class="my-2">${q.text}</div>${codeBlock}
        <div><b>התשובה שלך:</b> ${studentText(q, rec ? rec.answer : null)}</div>
        <div><b>התשובה הנכונה:</b> ${correctText(q)}</div>
        <div class="small mt-2"><b>הסבר והבסיס לבדיקה:</b> ${q.explanation}</div>
      </div>`;
    }).join("");

    const when = new Date().toLocaleString("he-IL");
    main.innerHTML = `
      <div id="report">
        <div class="text-center mb-4">
          <h1 class="h3 fw-bold">דוח שאלון: תור (Queue) ב-C#</h1>
          <div class="text-muted">תלמיד/ה: <b>${esc(state.studentName)}</b> · ${when}</div>
        </div>
        <div class="card card-q mb-4"><div class="card-body p-4">
          <div class="score-circle" style="border-color:${color};color:${color}"><span class="num">${sc}</span><span>מתוך 100</span></div>
          <p class="text-center fs-5 mt-3 mb-4">${msg}</p>
          <div class="row g-3">${byTopic}</div>
        </div></div>
        <div class="card card-q mb-4"><div class="card-body p-4">
          <h2 class="h5 fw-bold">איך חושב הציון</h2>
          <p class="mb-0 small">כל שאלה שווה ${POINTS} נקודות. שאלה נכונה מקבלת ${POINTS}, ושאלה שגויה, שדולגה או שלא נענתה מקבלת 0. בשאלות השלמת קוד (6–10) שאלה נחשבת נכונה רק אם כל החסרים נכונים. בשאלות פלט הבדיקה אינה רגישה לרווחים עודפים או לפסיקים.</p>
        </div></div>
        <div class="card card-q mb-4"><div class="card-body p-4"><div class="table-responsive">
          <table class="table align-middle mb-0"><thead><tr><th>#</th><th>נושא</th><th>סטטוס</th><th>נקודות</th><th data-html2canvas-ignore></th></tr></thead><tbody>${rows}</tbody></table>
        </div></div></div>
        <h2 class="h5 fw-bold mb-3">פירוט והסברים</h2>
        ${details}
      </div>
      <div class="d-flex flex-wrap gap-2 justify-content-center my-4">
        <button class="btn btn-primary" id="btnPdf"><i class="bi bi-file-earmark-pdf"></i> הורד PDF</button>
        <button class="btn btn-outline-danger" id="btnRestart"><i class="bi bi-arrow-repeat"></i> התחל שאלון חדש</button>
      </div>`;
    main.querySelectorAll("[data-go]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); goTo(+a.dataset.go); }));
    $("#btnPdf").onclick = downloadPdf;
    $("#btnRestart").onclick = restart;
    window.scrollTo({ top: 0 });
  }

  function downloadPdf() {
    if (typeof html2pdf === "undefined") { window.print(); return; }
    const d = new Date().toISOString().slice(0, 10);
    const el = $("#report");
    html2pdf().set({
      margin: 10,
      filename: `תור-C#-${state.studentName}-${d}.pdf`,
      image: { type: "jpeg", quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#f1f4f9" },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: [".detail", "tr"] }
    }).from(el).save();
  }

  function restart() {
    if (!confirm("כל הנתונים הקודמים יימחקו ויתחיל שאלון חדש. להמשיך?")) return;
    clearStorage(); state = null; renderLogin();
  }

  $("#btnRestartTop").onclick = restart;

  // ---------- boot ----------
  if (!state) renderLogin();
  else if (state.finished) renderResults();
  else renderQuestion();
})();
