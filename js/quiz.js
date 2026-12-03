/* =========================================
   문제 카드 — data/quiz.csv 에서 문제를 읽어 만듭니다
   사용법:
   <div class="quiz-list" data-quiz-set="solar"></div>
   <span class="quiz-score"></span>   (선택: 맞힌 문제 수 표시)

   - data-quiz-set 값과 CSV의 "세트" 열이 같은 문제만 그 자리에 나옵니다.
   - CSV 열: 세트, 번호, 문제, 보기1~보기4, 정답(보기 번호 1~4), 해설
   - 4지선다: 보기는 ①②③④ 번호와 함께 표시됩니다.
   - 보기를 누르면 정답/오답과 해설이 나오고, "다시 풀기"로 되돌립니다.
   - data-quiz-mode="slide" 를 붙이면 한 문제씩 넘겨 보는 슬라이드형이 됩니다.
   ※ 브라우저 보안 때문에 파일을 더블클릭해서 열면 CSV를 읽지 못합니다.
     서버실행.bat 으로 열거나 웹에 올려서 확인하세요.
   ========================================= */

(function () {
  const CSV_URL = "data/quiz.csv";
  const lists = Array.from(document.querySelectorAll("[data-quiz-set]"));
  const scoreEl = document.querySelector(".quiz-score");
  let cards = [];

  if (lists.length === 0) return;

  /* ---------- CSV 읽기 ---------- */
  // 따옴표("...") 안의 쉼표·줄바꿈도 처리합니다
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    text = text.replace(/^﻿/, ""); // 엑셀용 BOM 제거

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else field += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += ch;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }

    const header = rows.shift().map(function (h) { return h.trim(); });
    return rows
      .filter(function (r) { return r.some(function (v) { return v.trim() !== ""; }); })
      .map(function (r) {
        const obj = {};
        header.forEach(function (h, i) { obj[h] = (r[i] || "").trim(); });
        return obj;
      });
  }

  /* ---------- 문제 카드 만들기 ---------- */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildCard(q) {
    const card = el("article", "quiz-card");
    card.appendChild(el("p", "quiz-label", "문제 " + q["번호"]));
    card.appendChild(el("h3", "quiz-question", q["문제"]));

    const options = el("div", "quiz-options");
    const answer = parseInt(q["정답"], 10);
    const marks = ["①", "②", "③", "④"];
    ["보기1", "보기2", "보기3", "보기4"].forEach(function (key, i) {
      if (!q[key]) return;
      const btn = el("button", "quiz-option");
      btn.type = "button";
      btn.appendChild(el("span", "quiz-mark", marks[i]));
      btn.appendChild(document.createTextNode(q[key]));
      if (i + 1 === answer) btn.dataset.correct = "";
      options.appendChild(btn);
    });
    card.appendChild(options);

    const feedback = el("p", "quiz-feedback");
    feedback.hidden = true;
    card.appendChild(feedback);

    setupCard(card, q["해설"]);
    return card;
  }

  /* ---------- 정답 확인 동작 ---------- */
  function updateScore() {
    if (!scoreEl) return;
    const correct = cards.filter(function (c) {
      return c.dataset.state === "correct";
    }).length;
    scoreEl.textContent = "맞힌 문제 " + correct + " / " + cards.length;
  }

  function setupCard(card, explain) {
    const options = Array.from(card.querySelectorAll(".quiz-option"));
    const feedback = card.querySelector(".quiz-feedback");

    const retry = el("button", "quiz-retry", "다시 풀기");
    retry.type = "button";
    retry.hidden = true;
    card.appendChild(retry);

    options.forEach(function (option) {
      option.addEventListener("click", function () {
        const isCorrect = option.hasAttribute("data-correct");

        options.forEach(function (o) {
          o.disabled = true;
          if (o.hasAttribute("data-correct")) o.classList.add("is-correct");
        });
        if (!isCorrect) option.classList.add("is-wrong");

        feedback.textContent = "";
        feedback.appendChild(
          el("strong", isCorrect ? "is-correct" : "is-wrong", isCorrect ? "정답이에요! " : "아쉬워요. ")
        );
        feedback.appendChild(document.createTextNode(explain || ""));
        feedback.hidden = false;

        card.dataset.state = isCorrect ? "correct" : "wrong";
        retry.hidden = false;
        updateScore();
        card.dispatchEvent(new CustomEvent("quizchange", { bubbles: true }));
      });
    });

    function reset(moveFocus) {
      options.forEach(function (o) {
        o.disabled = false;
        o.classList.remove("is-correct", "is-wrong");
      });
      feedback.hidden = true;
      delete card.dataset.state;
      retry.hidden = true;
      updateScore();
      card.dispatchEvent(new CustomEvent("quizchange", { bubbles: true }));
      if (moveFocus) options[0].focus();
    }
    card.resetQuiz = reset;

    retry.addEventListener("click", function () {
      reset(true);
    });
  }

  /* ---------- 슬라이드형 (data-quiz-mode="slide") ----------
     한 번에 한 문제씩 보여 주고, 풀어야 "다음"으로 넘어갑니다.
     마지막에는 결과 화면이 나옵니다.
     ----------------------------------------------------- */
  function setupSlider(list, slideCards) {
    if (slideCards.length === 0) return;

    const total = slideCards.length;
    let index = 0;

    list.classList.add("quiz-slider");

    // 슬라이드 창 + 레일
    const viewport = el("div", "quiz-viewport");
    const track = el("div", "quiz-track");
    slideCards.forEach(function (c) { track.appendChild(c); });

    // 마지막 결과 화면
    const summary = el("article", "quiz-card quiz-summary");
    const summaryTitle = el("h3", "quiz-summary-title");
    const summaryScore = el("p", "quiz-summary-score");
    const restart = el("button", "button", "처음부터 다시 풀기");
    restart.type = "button";
    summary.appendChild(el("p", "quiz-label", "결과"));
    summary.appendChild(summaryTitle);
    summary.appendChild(summaryScore);
    summary.appendChild(restart);
    track.appendChild(summary);

    viewport.appendChild(track);
    list.appendChild(viewport);

    // 아래쪽 이동 버튼과 진행 표시
    const nav = el("div", "quiz-nav");
    const prev = el("button", "button button--ghost", "← 이전");
    const next = el("button", "button", "다음 →");
    prev.type = next.type = "button";
    const middle = el("div", "quiz-progress");
    const dots = el("div", "quiz-dots");
    const dotEls = slideCards.map(function () {
      const d = el("span", "quiz-dot");
      dots.appendChild(d);
      return d;
    });
    const progressText = el("span", "quiz-progress-text");
    progressText.setAttribute("aria-live", "polite");
    middle.appendChild(dots);
    middle.appendChild(progressText);
    nav.appendChild(prev);
    nav.appendChild(middle);
    nav.appendChild(next);
    list.appendChild(nav);

    const slides = Array.from(track.children);

    function correctCount() {
      return slideCards.filter(function (c) { return c.dataset.state === "correct"; }).length;
    }

    function render() {
      track.style.transform = "translateX(-" + index * 100 + "%)";

      // 보이지 않는 슬라이드는 키보드로도 못 가게
      slides.forEach(function (s, i) {
        s.inert = i !== index;
        s.setAttribute("aria-hidden", i !== index ? "true" : "false");
      });

      prev.disabled = index === 0;

      if (index < total) {
        next.hidden = false;
        next.disabled = !slideCards[index].dataset.state;
        next.textContent = index === total - 1 ? "결과 보기 →" : "다음 →";
        progressText.textContent = index + 1 + " / " + total;
      } else {
        next.hidden = true;
        progressText.textContent = "결과";
        const n = correctCount();
        summaryTitle.textContent =
          n === total ? "모두 맞혔어요! 🎉" : n >= total / 2 ? "잘했어요! 👍" : "다시 도전해 볼까요? 💪";
        summaryScore.textContent = total + "문제 중 " + n + "문제를 맞혔어요.";
      }

      dotEls.forEach(function (d, i) {
        const state = slideCards[i].dataset.state;
        d.classList.toggle("is-current", i === index);
        d.classList.toggle("is-correct", state === "correct");
        d.classList.toggle("is-wrong", state === "wrong");
      });
    }

    function go(newIndex) {
      index = newIndex;
      render();
      const target = index < total ? slides[index].querySelector(".quiz-option") : restart;
      if (target) target.focus({ preventScroll: true });
    }

    prev.addEventListener("click", function () { if (index > 0) go(index - 1); });
    next.addEventListener("click", function () { if (index < total) go(index + 1); });

    restart.addEventListener("click", function () {
      slideCards.forEach(function (c) { c.resetQuiz(false); });
      go(0);
    });

    // 문제를 풀면 "다음" 버튼이 켜지고 초점이 그리로 갑니다
    list.addEventListener("quizchange", function (e) {
      render();
      if (e.target.dataset.state && !next.disabled) next.focus({ preventScroll: true });
    });

    render();
  }

  /* ---------- 불러와서 화면에 넣기 ---------- */
  fetch(CSV_URL)
    .then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.text();
    })
    .then(function (text) {
      const questions = parseCSV(text);

      lists.forEach(function (list) {
        const set = list.dataset.quizSet;
        const listCards = questions
          .filter(function (q) { return q["세트"] === set; })
          .sort(function (a, b) { return Number(a["번호"]) - Number(b["번호"]); })
          .map(function (q) {
            const card = buildCard(q);
            cards.push(card);
            return card;
          });

        if (list.dataset.quizMode === "slide") {
          setupSlider(list, listCards);
        } else {
          listCards.forEach(function (card) { list.appendChild(card); });
        }
      });
      updateScore();
    })
    .catch(function () {
      lists.forEach(function (list) {
        list.appendChild(
          el(
            "p",
            "quiz-error",
            "문제를 불러오지 못했어요. 파일을 더블클릭해서 열면 문제 파일(CSV)을 읽을 수 없어요. " +
              "홈페이지 폴더의 '서버실행.bat'으로 열어 주세요."
          )
        );
      });
    });
})();
