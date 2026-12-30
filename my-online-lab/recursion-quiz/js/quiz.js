/* לוגיקת השאלון: כניסה, ניווט, בדיקה, דילוג, ציון ותוצאות. */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const TOTAL = QUESTIONS.length;
  const STATUS_TEXT = { correct: "נכונה", wrong: "שגויה", skipped: "דולגה", unanswered: "לא נענתה" };

  let state = null; // { student, currentQuestion, finished, answers }

  /* ---------- עזרים ---------- */
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else node.setAttribute(k, v);
    }
    (Array.isArray(children) ? children : [children]).forEach((c) => {
      if (c) node.append(c);
    });
    return node;
  }

  const normalize = (s) => s.replace(/\s+/g, "").replace(/;+$/, "");

  function isCorrect(q, value) {
    const v = normalize(value);
    return q.accepted.some((a) => normalize(a) === v);
  }

  function save() {
    Store.write(state);
    $("storageWarning").classList.toggle("d-none", !Store.isMemoryOnly());
  }

  function ans(id) {
    if (!state.answers[id]) state.answers[id] = { draft: "", checkedValue: "", status: "unanswered", attempts: 0 };
    return state.answers[id];
  }

  function showView(name) {
    ["loginScreen", "quizScreen", "resultScreen"].forEach((v) => $(v).classList.toggle("d-none", v !== name));
    $("mainHeader").classList.toggle("d-none", name === "loginScreen");
    window.scrollTo({ top: 0 });
  }

  function confirmDialog(title, body, okText, onOk) {
    $("confirmTitle").textContent = title;
    $("confirmBody").textContent = body;
    $("confirmOk").textContent = okText || "אישור";
    const modal = bootstrap.Modal.getOrCreateInstance($("confirmModal"));
    $("confirmOk").onclick = () => {
      modal.hide();
      onOk();
    };
    modal.show();
  }

  /* הדגשת תחביר קלה לקוד C# */
  function appendHighlighted(parent, text) {
    const re = /\b(static|void|if|return|new)\b|\b(int|string|bool)\b|\b(\d+)\b|\b([A-Z][A-Za-z]*)(?=\()/g;
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) parent.append(text.slice(last, m.index));
      const cls = m[1] ? "tk-kw" : m[2] ? "tk-type" : m[3] ? "tk-num" : "tk-fn";
      parent.append(el("span", { class: cls, text: m[0] }));
      last = re.lastIndex;
    }
    if (last < text.length) parent.append(text.slice(last));
  }

  /* ---------- Header ---------- */
  function buildNav() {
    const nav = $("questionNav");
    nav.innerHTML = "";
    QUESTIONS.forEach((q, i) => {
      const b = el("button", {
        type: "button",
        class: "qbtn" + (i === 5 ? " part-sep" : ""),
        "data-index": i,
        "aria-label": `שאלה ${q.id}`,
        title: `שאלה ${q.id}: ${q.title}`,
        text: String(q.id),
      });
      b.addEventListener("click", () => goTo(i));
      nav.append(b);
    });
  }

  function updateHeader() {
    document.querySelectorAll("#questionNav .qbtn").forEach((b) => {
      const i = Number(b.dataset.index);
      const st = ans(QUESTIONS[i].id).status;
      b.className = "qbtn" + (i === 5 ? " part-sep" : "") + (st !== "unanswered" ? " s-" + st : "") +
        (i === state.currentQuestion && !state.finished ? " current" : "");
    });
    const answered = QUESTIONS.filter((q) => ["correct", "wrong"].includes(ans(q.id).status)).length;
    $("progressText").textContent = `נענו ${answered} מתוך ${TOTAL} שאלות`;
    $("progressBar").style.width = `${(answered / TOTAL) * 100}%`;
    $("studentNameLabel").textContent = state.student.fullName;
    $("studentNameLabelMobile").textContent = state.student.fullName;
  }

  /* ---------- מסך שאלה ---------- */
  function renderQuestion() {
    const i = state.currentQuestion;
    const q = QUESTIONS[i];
    const a = ans(q.id);

    const badge = $("partBadge");
    badge.textContent = PARTS[q.part];
    badge.className = "badge rounded-pill " + (q.part === "stop" ? "text-bg-primary" : "text-bg-info");
    $("questionCounter").textContent = `שאלה ${q.id} מתוך ${TOTAL}`;
    $("questionTitle").textContent = q.title;
    $("questionTask").textContent = q.task;

    // קוד עם שדה השלמה
    const box = $("codeBox");
    box.innerHTML = "";
    let input = null;
    q.code.split("\n").forEach((line) => {
      const row = el("div", { class: "code-line" });
      if (line.includes(BLANK)) {
        const [before, after] = line.split(BLANK);
        appendHighlighted(row, before);
        input = el("input", {
          type: "text", class: "blank-input", autocomplete: "off", spellcheck: "false",
          "aria-label": "השלימו את הקוד החסר", placeholder: "כתבו כאן",
        });
        input.value = a.draft;
        row.append(input);
        appendHighlighted(row, after);
      } else {
        appendHighlighted(row, line);
      }
      box.append(row);
    });

    input.addEventListener("input", () => {
      a.draft = input.value;
      input.classList.remove("ok", "bad");
      save();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") check();
    });

    // כפתורים
    $("btnPrev").disabled = i === 0;
    const last = i === TOTAL - 1;
    $("btnNext").textContent = last ? "סיום שאלון" : "הבא ←";
    $("btnNext").onclick = last ? promptFinish : () => goTo(i + 1);
    $("btnSkip").disabled = a.status === "correct";

    renderFeedback(q, a, input);
    updateHeader();
    showView("quizScreen");
    input.focus();
  }

  function renderFeedback(q, a, input) {
    const box = $("feedbackBox");
    box.className = "feedback mt-3 d-none";
    box.innerHTML = "";
    input && input.classList.remove("ok", "bad");

    const sb = $("statusBadge");
    sb.textContent = STATUS_TEXT[a.status];
    sb.className = "badge ms-auto status-badge-" + a.status;

    if (a.status === "skipped") {
      box.className = "feedback info mt-3";
      box.textContent = "דילגת על שאלה זו, אפשר לחזור ולענות עליה בכל שלב.";
    } else if (a.status === "correct") {
      input && input.classList.add("ok");
      box.className = "feedback ok mt-3";
      box.append(el("strong", { text: "תשובה נכונה! " }), q.feedback);
    } else if (a.status === "wrong") {
      input && input.classList.add("bad");
      box.className = "feedback bad mt-3";
      box.append(
        el("div", { class: "fw-bold mb-1", text: "התשובה אינה נכונה." }),
        el("div", { class: "mb-2", text: q.explanation }),
        el("div", {}, [
          "התשובה הנכונה: ",
          el("span", { class: "answer-code", text: q.correctAnswer }),
        ])
      );
    }
  }

  function showNotice(msg) {
    const box = $("feedbackBox");
    box.className = "feedback info mt-3";
    box.textContent = msg;
  }

  function check() {
    const q = QUESTIONS[state.currentQuestion];
    const a = ans(q.id);
    const value = a.draft.trim();
    if (!value) {
      showNotice("יש להזין תשובה לפני הבדיקה.");
      return;
    }
    a.checkedValue = value;
    a.attempts += 1;
    a.status = isCorrect(q, value) ? "correct" : "wrong";
    save();
    renderFeedback(q, a, document.querySelector(".blank-input"));
    $("btnSkip").disabled = a.status === "correct";
    updateHeader();
  }

  function skip() {
    const q = QUESTIONS[state.currentQuestion];
    const a = ans(q.id);
    if (a.status === "unanswered") {
      a.status = "skipped";
      save();
    }
    if (state.currentQuestion === TOTAL - 1) {
      updateHeader();
      promptFinish();
    } else {
      goTo(state.currentQuestion + 1);
    }
  }

  function goTo(i) {
    state.currentQuestion = Math.max(0, Math.min(TOTAL - 1, i));
    state.finished = false;
    save();
    renderQuestion();
  }

  /* ---------- סיום ותוצאות ---------- */
  function promptFinish() {
    const open = QUESTIONS.filter((q) => !["correct", "wrong"].includes(ans(q.id).status)).length;
    const body = open > 0
      ? `נשארו ${open} שאלות שלא נענו או שדולגו. הן יקבלו 0 נקודות. לסיים את השאלון?`
      : "כל השאלות נענו. לסיים את השאלון ולראות את התוצאות?";
    confirmDialog("סיום שאלון", body, "סיים והצג ציון", finish);
  }

  function finish() {
    state.finished = true;
    state.finishedAt = new Date().toISOString();
    save();
    showResults();
  }

  function computeScore() {
    const res = { total: 0, parts: { stop: 0, code: 0 }, counts: { correct: 0, wrong: 0, skipped: 0, unanswered: 0 } };
    QUESTIONS.forEach((q) => {
      const st = ans(q.id).status;
      res.counts[st] += 1;
      if (st === "correct") {
        res.total += POINTS_PER_QUESTION;
        res.parts[q.part] += POINTS_PER_QUESTION;
      }
    });
    return res;
  }

  function levelText(score) {
    if (score >= 90) return "רמה: מצוין. שליטה טובה ברקורסיה!";
    if (score >= 75) return "רמה: טוב מאוד. עוד קצת תרגול ותגיעו למצוין.";
    if (score >= 56) return "רמה: טוב. כדאי לחזור על השאלות ששגיתם בהן.";
    return "מומלץ לחזור על החומר ולנסות שוב. תנאי עצירה והתקדמות לעבר התנאי הם המפתח.";
  }

  function showResults() {
    const r = computeScore();
    $("reportName").textContent = state.student.fullName;
    $("reportDate").textContent = new Date(state.finishedAt || Date.now()).toLocaleDateString("he-IL");
    $("scoreValue").textContent = String(r.total);
    $("levelText").textContent = levelText(r.total);
    $("countsText").textContent =
      `נכונות: ${r.counts.correct} | שגויות: ${r.counts.wrong} | דולגו: ${r.counts.skipped} | לא נענו: ${r.counts.unanswered}`;

    const parts = $("partScores");
    parts.innerHTML = "";
    Object.keys(PARTS).forEach((p) => {
      parts.append(
        el("div", { class: "col-sm-6" }, el("div", { class: "part-card" }, [
          el("div", { class: "fw-semibold", text: PARTS[p] }),
          el("div", { class: "fs-5", text: `${r.parts[p]} מתוך 50` }),
        ]))
      );
    });

    const list = $("detailList");
    list.innerHTML = "";
    QUESTIONS.forEach((q) => {
      const a = ans(q.id);
      const item = el("div", { class: "detail-item pdf-keep" });
      item.append(
        el("div", { class: "d-flex flex-wrap align-items-center gap-2 mb-2" }, [
          el("strong", { text: `שאלה ${q.id}: ${q.title}` }),
          el("span", { class: "badge bg-light text-dark border", text: PARTS[q.part] }),
          el("span", { class: "badge ms-auto status-badge-" + a.status, text: STATUS_TEXT[a.status] }),
        ]),
        el("div", { class: "mb-1" }, [
          "תשובת התלמיד: ",
          a.checkedValue ? el("span", { class: "code-inline", text: a.checkedValue }) : "—",
        ])
      );
      if (a.status === "correct") {
        item.append(el("div", { class: "text-success", text: q.feedback }));
      } else {
        item.append(
          el("div", { class: "mb-1" }, ["התשובה הנכונה: ", el("span", { class: "code-inline", text: q.correctAnswer })]),
          el("div", { class: "text-muted", text: "הסבר: " + q.explanation })
        );
      }
      list.append(item);
    });

    updateHeader();
    document.querySelectorAll("#questionNav .qbtn").forEach((b) => b.classList.remove("current"));
    showView("resultScreen");
  }

  /* ---------- כניסה והתחלה מחדש ---------- */
  function validName(raw) {
    const name = raw.trim().replace(/\s+/g, " ");
    const ok = /^[\p{L}][\p{L}'"׳״.\-\s]*$/u.test(name) && name.split(" ").length >= 2;
    return ok ? name : null;
  }

  function startNew(name) {
    state = {
      student: { fullName: name, startedAt: new Date().toISOString() },
      currentQuestion: 0,
      finished: false,
      answers: {},
    };
    save();
    renderQuestion();
  }

  function restart() {
    confirmDialog(
      "התחלת שאלון מחדש",
      "כל הנתונים השמורים (שם, תשובות וציון) יימחקו ולא ניתן יהיה לשחזר אותם. להמשיך?",
      "כן, מחק והתחל מחדש",
      () => {
        Store.clear();
        state = null;
        $("fullName").value = "";
        $("fullName").classList.remove("is-invalid");
        showView("loginScreen");
        $("fullName").focus();
      }
    );
  }

  function init() {
    buildNav();

    $("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = validName($("fullName").value);
      $("fullName").classList.toggle("is-invalid", !name);
      if (name) startNew(name);
    });
    $("btnCheck").addEventListener("click", check);
    $("btnSkip").addEventListener("click", skip);
    $("btnPrev").addEventListener("click", () => goTo(state.currentQuestion - 1));
    $("headerResults").addEventListener("click", promptFinish);
    $("headerRestart").addEventListener("click", restart);
    $("btnRestartResult").addEventListener("click", restart);
    $("btnBackToQuiz").addEventListener("click", () => goTo(state.currentQuestion));
    $("btnPdf").addEventListener("click", () => downloadReportPdf(state.student.fullName));

    // המשך אוטומטי אחרי רענון דף
    const saved = Store.read();
    if (saved && saved.student && saved.answers) {
      state = saved;
      if (state.finished) showResults();
      else renderQuestion();
    } else {
      showView("loginScreen");
      $("fullName").focus();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
