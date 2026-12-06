/**
 * Renderiza as telas do jogo a partir de problemas e do estado da sessão.
 * Não toma decisões de regra: apenas traduz dados já calculados para o DOM.
 */
(function (root) {
  "use strict";

  const SD = (root.SD = root.SD || {});
  const { REGIONS, keysFor, SCORE } = SD.math;
  const { formatCountdown } = SD.time;
  const { $, escapeHTML, formatNumber, prefersReducedMotion } = SD.dom;

  let celebrationTimer = null;

  // Movimento é opcional: sem motion.js, os números e estados mudam direto.
  const motion = () => SD.motion;
  const countTo = (element, value, options) =>
    motion() ? motion().countTo(element, value, options) : (element.textContent = String(value));
  const replay = (element, className) => motion()?.replay(element, className);

  // Conjuntos que contêm cada região; o restante dos círculos é excluído por máscara.
  const MEMBERSHIP = {
    a: ["a"],
    b: ["b"],
    c: ["c"],
    ab: ["a", "b"],
    ac: ["a", "c"],
    bc: ["b", "c"],
    abc: ["a", "b", "c"],
    none: [],
  };

  /**
   * Desenha uma forma exata para cada região do diagrama, usando recortes
   * (pertence) e máscaras (não pertence). Elas acendem quando o campo da
   * região recebe foco, mostrando onde aquele número mora no diagrama.
   */
  function regionShapes(keys, circles, height) {
    const sets = ["a", "b", "c"].slice(0, circles.length);
    const box = `x="14" y="14" width="512" height="${height - 28}" rx="15"`;
    const circleById = Object.fromEntries(sets.map((set, index) => [set, circles[index]]));
    const circleTag = ([x, y, r], fill = "") =>
      `<circle cx="${x}" cy="${y}" r="${r}"${fill ? ` fill="${fill}"` : ""}/>`;
    const defs = sets
      .map((set) => `<clipPath id="vr-clip-${set}">${circleTag(circleById[set])}</clipPath>`)
      .concat(
        keys.map((key) => {
          const outside = sets.filter((set) => !MEMBERSHIP[key].includes(set));
          return `<mask id="vr-mask-${key}"><rect ${box} fill="#fff"/>${outside.map((set) => circleTag(circleById[set], "#000")).join("")}</mask>`;
        })
      )
      .join("");
    const shapes = keys
      .map((key, index) => {
        const inside = MEMBERSHIP[key];
        const open = inside.map((set) => `<g clip-path="url(#vr-clip-${set})">`).join("");
        const close = "</g>".repeat(inside.length);
        return `<g class="venn-region" data-shape="${key}" style="--i:${index}" mask="url(#vr-mask-${key})">${open}<rect ${box}/>${close}</g>`;
      })
      .join("");
    return { defs: `<defs>${defs}</defs>`, shapes: `<g class="venn-regions">${shapes}</g>` };
  }

  function inputMarkup(problem, key, idPrefix = "side") {
    const location = idPrefix === "diagram" ? " no diagrama" : " no painel";
    const extraClass = key === "union" ? "union-input" : "";
    return `<input type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" id="${idPrefix}-${key}" data-region="${key}" class="${extraClass}" aria-label="${escapeHTML(problem.labels[key])}${location}" placeholder="?" aria-invalid="false" aria-describedby="feedback">`;
  }

  /** Atualiza a trilha de progresso e marca a etapa atual para leitores de tela. */
  function renderMissionTrack(stage, missionIndex) {
    const active = stage === "challenge" ? 3 : missionIndex;
    const titles = ["Clube Escolar", "Redes Sociais", "Festa de Lançamento", "Desafio final"];
    $("mission-track").innerHTML = titles
      .map(
        (title, index) =>
          `<li class="${index === active ? "active" : index < active ? "done" : ""}" ${index === active ? 'aria-current="step"' : ""}><span>${index < active ? "✓" : String(index + 1).padStart(2, "0")}</span>${title}</li>`
      )
      .join("");
  }

  /**
   * Desenha os círculos do diagrama e posiciona os campos de cada região.
   * As posições vêm de math.js para manter desenho e gabarito alinhados.
   */
  function renderVenn(problem, challenge) {
    const three = problem.count === 3;
    const venn = $("venn");
    venn.classList.toggle("three", three);
    const height = three ? 450 : 400;
    const circles = three
      ? [
          [206, 159, 125, "#72ebd9"],
          [334, 159, 125, "#b0b5ff"],
          [270, 269, 125, "#f3da79"],
        ]
      : [
          [185, 190, 132, "#72ebd9"],
          [355, 190, 132, "#b0b5ff"],
        ];

    const keys = keysFor(problem.count);
    const regions = regionShapes(keys, circles, height);
    venn.innerHTML = `<svg viewBox="0 0 540 ${height}" aria-hidden="true">${regions.defs}<rect class="venn-universe" x="14" y="14" width="512" height="${height - 28}" rx="15" fill="#0b1729" stroke="#344a65"/>${regions.shapes}<text x="32" y="39">U = ${problem.universe}</text>${circles.map(([x, y, r, color], index) => `<circle class="venn-circle" style="--i:${index}" pathLength="1" cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity=".09" stroke="${color}" stroke-width="1.5" stroke-opacity=".85"/>`).join("")}</svg>${keys
      .map((key, index) => {
        const region = REGIONS[key];
        const xy = three ? region.xy3 : region.xy2;
        const short =
          three && ["ab", "ac", "bc"].includes(key)
            ? `${region.short} sem ${key === "ab" ? "C" : key === "ac" ? "B" : "A"}`
            : region.short;
        return `<label class="region-field" data-field="${key}" style="left:${xy[0]}%;top:${xy[1]}%;--i:${index}" title="${escapeHTML(problem.labels[key])}">${inputMarkup(problem, key, "diagram")}<span class="region-short">${short}</span></label>`;
      })
      .join("")}`;

    $("venn-legend").innerHTML = problem.sets
      .map(
        (set, index) =>
          `<span class="legend-item"><span class="legend-dot" aria-hidden="true"></span><strong>${String.fromCharCode(65 + index)}</strong> ${escapeHTML(set)}</span>`
      )
      .join("");

    $("union-slot").innerHTML = challenge
      ? `<div class="challenge-prompt"><strong>PERGUNTA DO CASO</strong><br>${escapeHTML(problem.question.text)}</div>`
      : `<div class="union-row"><label for="diagram-union">${escapeHTML(problem.labels.union)}<small>Total da união ${three ? "A ∪ B ∪ C" : "A ∪ B"}</small></label>${inputMarkup(problem, "union", "diagram")}</div>`;
  }

  /**
   * Redesenha o caso inteiro: cabeçalho, pistas, diagrama, campos, dicas e
   * botões. Também limpa qualquer estado visual do caso anterior.
   */
  function renderCase(problem, sessionState, challenge, durationMs = 0) {
    $("mission-kicker").textContent = challenge
      ? `DESAFIO FINAL / CASO ${sessionState.challenge + 1} DE 5`
      : `DOSSIÊ ${String(sessionState.mission + 1).padStart(2, "0")} / 03`;
    $("case-title").textContent = problem.title;
    countTo($("score"), sessionState.score);
    renderCaseValue(challenge ? SCORE.challenge : SCORE.missionBase, challenge);
    $("timer-label").textContent = challenge ? "TEMPO RESTANTE" : "TEMPO DE CASO";
    $("timer").textContent = challenge ? formatCountdown(durationMs) : "00:00";
    $("timer").setAttribute(
      "aria-label",
      challenge
        ? `Tempo restante nesta questão: ${durationMs / 1000} segundos`
        : "Tempo decorrido nesta missão"
    );
    $("timer-announcement").textContent = "";
    document.querySelector(".timer-stat").classList.remove("urgent");
    $("timer-bar").hidden = true;
    $("timer-progress").style.width = "0%";
    renderMissionTrack(sessionState.stage, sessionState.mission);
    replay($("game-grid"), "case-enter");
    replay(document.querySelector(".game-topline"), "case-enter");

    $("story-title").textContent = problem.storyTitle;
    $("story").textContent = problem.story;
    $("clues").innerHTML = problem.clues
      .map((clue) => `<li><strong>${clue.value}</strong><span>${escapeHTML(clue.text)}</span></li>`)
      .join("");
    $("detective-note").textContent = problem.note;
    $("diagram-mode").textContent = `${problem.count} CONJUNTOS`;
    $("diagram-instruction").textContent = challenge
      ? "Use as regiões como rascunho e responda à pergunta final."
      : "Digite uma quantidade em cada região.";
    renderVenn(problem, challenge);

    $("answers-title").textContent = challenge ? "A pergunta final" : "Feche a contagem";
    $("answer-fields").innerHTML = challenge
      ? ""
      : [...keysFor(problem.count), "union"]
          .map(
            (key) =>
              `<div class="answer-row" data-row="${key}"><label for="side-${key}"><span class="answer-dot" aria-hidden="true"></span>${escapeHTML(problem.labels[key])}</label>${inputMarkup(problem, key)}</div>`
          )
          .join("");
    $("challenge-question").hidden = !challenge;
    $("challenge-question").innerHTML = challenge
      ? `<label for="final-answer">${escapeHTML(problem.question.text)}</label><input id="final-answer" class="final-answer" data-region="final" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" placeholder="Sua resposta" aria-invalid="false" aria-describedby="final-answer-help feedback"><small id="final-answer-help">Uma tentativa · 100 pontos · ${problem.universe} pessoas no universo · ${durationMs / 1000} segundos</small>`
      : "";

    $("feedback").className = "feedback";
    $("feedback").textContent = challenge
      ? "O tempo começou. O rascunho é opcional; só a resposta final será avaliada."
      : "As pistas estão na mesa. Qual é a sua dedução?";
    $("hint-area").hidden = true;
    $("hint-area").innerHTML = "";
    $("explanation").hidden = true;
    $("explanation").innerHTML = "";
    $("venn").classList.remove("is-solved", "is-failed");
    $("next-button").disabled = true;
    $("next-button").innerHTML =
      `${challenge ? (sessionState.challenge === 4 ? "Ver Resultado" : "Próximo Caso") : sessionState.mission === 2 ? "Iniciar Desafio Final" : "Próxima Missão"} <span aria-hidden="true">→</span>`;
    ["verify-side", "verify-bottom", "hint-side", "hint-bottom"].forEach((id) => {
      $(id).disabled = false;
    });
    $("bottom-note").textContent = challenge
      ? "Cada questão certa vale 100 pontos."
      : "Toda pessoa conta. Uma vez só.";
  }

  const FIELD_STATES = ["correct", "incorrect", "needs-value", "needs-format"];

  /** Remove todos os destaques visuais e de acessibilidade de um campo. */
  function resetFieldState(field) {
    field.setAttribute("aria-invalid", "false");
    field.classList.remove(...FIELD_STATES);
    field.closest(".region-field, .answer-row")?.classList.remove(...FIELD_STATES);
  }

  /** Espelha o valor digitado no outro campo da mesma região e limpa o erro antigo. */
  function syncInput(input, values) {
    const key = input.dataset.region;
    values[key] = input.value;
    document.querySelectorAll(`[data-region="${key}"]`).forEach((field) => {
      if (field !== input) field.value = input.value;
      resetFieldState(field);
    });
  }

  /** Marca os campos conferidos como corretos ou aponta os que precisam de revisão. */
  function markFields(wrong, keys) {
    keys.forEach((key) => {
      document.querySelectorAll(`[data-region="${key}"]`).forEach((input) => {
        const incorrect = wrong.includes(key);
        input.classList.remove("needs-value", "needs-format");
        input.setAttribute("aria-invalid", String(incorrect));
        input.classList.toggle("correct", !incorrect);
        input.classList.toggle("incorrect", incorrect);
        const row = input.closest(".region-field, .answer-row");
        row?.classList.remove("needs-value", "needs-format");
        row?.classList.toggle("correct", !incorrect);
        row?.classList.toggle("incorrect", incorrect);
        replay(input, incorrect ? "shake" : "pop");
      });
    });
  }

  /**
   * Destaca campos vazios ou mal formatados sem julgá-los como erro de conteúdo.
   * Devolve a chave do primeiro bloqueio para que o app mova o foco até ele.
   */
  function markValidation(diagnosis) {
    document.querySelectorAll("#game-screen input[data-region]").forEach(resetFieldState);
    const blockers = (diagnosis.entries || []).filter((entry) => entry.missing || entry.invalid);
    blockers.forEach((entry) => {
      const stateClass = entry.missing ? "needs-value" : "needs-format";
      document.querySelectorAll(`[data-region="${entry.key}"]`).forEach((input) => {
        input.setAttribute("aria-invalid", "true");
        input.classList.add(stateClass);
        input.closest(".region-field, .answer-row")?.classList.add(stateClass);
      });
    });
    return blockers[0]?.key || null;
  }

  /** Atualiza a pontuação com contagem animada e um brilho rápido no indicador. */
  function renderScore(score) {
    const element = $("score");
    const previous = Number(element.dataset.value ?? score);
    countTo(element, score);
    if (score > previous) replay(element.closest(".stat"), "bump");
  }

  /** Atualiza o valor do caso; quando ele cai, o indicador pisca em alerta. */
  function renderCaseValue(value, challenge) {
    $("case-value-label").textContent = challenge ? "VALOR DA QUESTÃO" : "VALOR DO CASO";
    const element = $("case-value");
    const previous = Number(element.dataset.value ?? value);
    countTo(element, value, { duration: 450 });
    if (value < previous) replay(element.closest(".stat"), "drop");
  }

  /** Acende no diagrama a região do campo em foco ou sob o ponteiro. */
  function highlightRegion(key, active) {
    const venn = $("venn");
    venn.querySelectorAll(".venn-region.is-focus, .region-field.is-focus").forEach((node) => {
      node.classList.remove("is-focus");
    });
    if (!active || !key) return;
    const keys = key === "union" ? Object.keys(MEMBERSHIP).filter((k) => k !== "none") : [key];
    keys.forEach((name) => {
      venn.querySelector(`.venn-region[data-shape="${name}"]`)?.classList.add("is-focus");
    });
    venn.querySelector(`.region-field[data-field="${key}"]`)?.classList.add("is-focus");
  }

  /**
   * Carimba o diagrama ao encerrar o caso. O carimbo é decorativo: o resultado
   * já é anunciado pelo feedback textual.
   */
  function stampCase(text, tone) {
    const venn = $("venn");
    venn.querySelector(".case-stamp")?.remove();
    venn.classList.toggle("is-solved", tone === "success");
    venn.classList.toggle("is-failed", tone !== "success");
    venn.insertAdjacentHTML(
      "beforeend",
      `<span class="case-stamp ${tone === "success" ? "" : "is-warning"}" aria-hidden="true">${escapeHTML(text)}</span>`
    );
  }

  /** Mostra o texto, a barra e o estado de urgência do relógio. */
  function renderTimer(snapshot) {
    $("timer").textContent = snapshot.display;
    document.querySelector(".timer-stat").classList.toggle("urgent", snapshot.urgent);
    const bar = $("timer-bar");
    bar.hidden = snapshot.mode !== "down";
    $("timer-progress").style.width = `${Math.max(0, Math.min(100, snapshot.progress * 100))}%`;
  }

  /** Anuncia o aviso de 10 segundos em uma região viva para leitores de tela. */
  function announceTimeWarning() {
    $("timer-announcement").textContent = "Atenção: restam 10 segundos neste caso.";
  }

  /** Bloqueia o caso resolvido e libera apenas o avanço para a próxima etapa. */
  function lockCase() {
    document.querySelectorAll("#game-screen input").forEach((input) => {
      input.disabled = true;
    });
    ["verify-side", "verify-bottom", "hint-side", "hint-bottom"].forEach((id) => {
      $(id).disabled = true;
    });
    $("next-button").disabled = false;
    document.querySelector(".timer-stat").classList.remove("urgent");
  }

  /** Escolhe o campo que está visível e habilitado para receber o foco. */
  function getVisibleField(key) {
    const fields = document.querySelectorAll(`#game-screen [data-region="${key}"]`);
    return [...fields].find((field) => !field.disabled && field.offsetParent !== null) || null;
  }

  /** Exibe apenas as dicas já compradas e o custo restante do caso. */
  function showHints(problem, hintCount, challenge, caseValue) {
    const area = $("hint-area");
    if (hintCount <= 0) {
      area.hidden = true;
      area.innerHTML = "";
      return;
    }
    area.hidden = false;
    const footer = challenge
      ? "Dicas gratuitas no desafio final. Reler não altera a pontuação."
      : `Valor atual da missão: ${caseValue} pts. Reler dicas já liberadas não custa pontos.`;
    area.innerHTML = `<strong>Dicas liberadas · ${hintCount} de ${problem.hints.length}</strong><ol class="hint-list">${problem.hints
      .slice(0, hintCount)
      .map(
        (hint, index) =>
          `<li${index === hintCount - 1 ? ' class="is-new"' : ""}><span>${String(index + 1).padStart(2, "0")}</span><p>${escapeHTML(hint)}</p></li>`
      )
      .join("")}</ol><p class="hint-reread">${footer}</p>`;
  }

  /** Preenche o diálogo de confirmação com o custo antes e depois da dica. */
  function renderHintDialog(problem, { challenge, count, cost, before, after }) {
    $("hint-dialog-title").textContent = challenge
      ? "Revelar dica gratuita?"
      : "Revelar mais uma dica?";
    $("hint-dialog-message").textContent = challenge
      ? `A dica ${count} de ${problem.hints.length} ajuda a interpretar a pergunta. No desafio final, ela não desconta pontos.`
      : `A dica ${count} de ${problem.hints.length} reduz o valor desta missão. Dicas já liberadas podem ser relidas sem custo.`;
    const valueText =
      challenge || after === before
        ? `Valor atual${challenge ? " da questão" : " do caso"}: ${before} pts${challenge ? "" : ` (mínimo de ${SCORE.missionMinimum})`}`
        : `Valor do caso: ${before} → ${after} pts`;
    $("hint-dialog-cost").innerHTML =
      `<span>Custo desta dica</span><strong>${challenge ? "0 pts" : `−${cost} pts`}</strong><small>${valueText}</small>`;
    $("confirm-hint").innerHTML = challenge
      ? 'Revelar dica grátis <span aria-hidden="true">✧</span>'
      : `Revelar dica <span aria-hidden="true">−${cost}</span>`;
  }

  /** Monta a conta de inclusão-exclusão correspondente ao caso. */
  function formulaFor(problem) {
    const totals = problem.totals;
    return problem.count === 2
      ? `n(A ∪ B) = ${totals.a} + ${totals.b} − ${totals.ab} = ${problem.solution.union}`
      : `n(A ∪ B ∪ C) = ${totals.a} + ${totals.b} + ${totals.c} − ${totals.ab} − ${totals.ac} − ${totals.bc} + ${totals.abc} = ${problem.solution.union}`;
  }

  /**
   * Mostra a solução depois da tentativa, com a conta e as regiões disjuntas.
   * No desafio, acrescenta a pergunta sorteada e a explicação específica.
   */
  function showExplanation(problem, stage, title) {
    const explanation = $("explanation");
    const challenge = stage === "challenge";
    explanation.hidden = false;
    explanation.innerHTML = `<p class="eyebrow">CASO EXPLICADO / INCLUSÃO-EXCLUSÃO</p><h2 id="explanation-title">${title}</h2>${challenge ? `<p><strong>${escapeHTML(problem.question.text)} Resposta: ${problem.question.answer}.</strong><br>${escapeHTML(problem.question.explanation)}</p>` : ""}<p>${problem.count === 2 ? "Somamos os dois conjuntos e subtraímos a interseção, que apareceu duas vezes." : "Somamos os três conjuntos, subtraímos as interseções dos pares e somamos a tripla. Os elementos do centro foram somados três vezes e subtraídos três vezes; é preciso incluí-los uma vez."}</p><strong class="calculation">${formulaFor(problem)}</strong><p>Nenhum = ${problem.universe} − ${problem.solution.union} = ${problem.solution.none}. As regiões abaixo são disjuntas: juntas, incluindo “nenhum”, somam ${problem.universe}.</p><div class="solution-grid">${keysFor(
      problem.count
    )
      .map(
        (key) => `<span>${escapeHTML(problem.labels[key])}: <b>${problem.solution[key]}</b></span>`
      )
      .join("")}</div>`;
  }

  /** Preenche o relatório final com o resumo calculado por scoring.js. */
  function renderResults(summary) {
    $("final-score").dataset.value = "0";
    $("final-accuracy").dataset.value = "0";
    countTo($("final-score"), summary.score, { format: formatNumber, duration: 1200 });
    countTo($("final-accuracy"), summary.accuracy, {
      format: (value) => `${value}%`,
      duration: 1200,
    });
    $("accuracy-detail").textContent = summary.accuracyDetail;
    $("best-mission").textContent = summary.best?.title || "—";
    $("best-detail").textContent = summary.bestDetail;
    $("personal-message").textContent = summary.personalMessage;
    $("result-breakdown").innerHTML =
      summary.missions
        .map((item) => `<span>${escapeHTML(item.title)} <strong>${item.points} pts</strong></span>`)
        .join("") +
      `<span>Desafio final <strong>${summary.finalHits}/5 · ${summary.finalHits * 100} pts</strong></span>`;
  }

  /** Cria a chuva de confetes por 2,3 s, exceto para quem prefere movimento reduzido. */
  function celebrate() {
    if (prefersReducedMotion()) return;
    clearTimeout(celebrationTimer);
    $("celebration").innerHTML = Array.from(
      { length: 36 },
      (_, index) =>
        `<span class="confetti" style="left:${(index * 2.79) % 100}%;animation-delay:${(index % 6) * 0.05}s;--r:${index * 23}deg;--drift:${((index % 7) - 3) * 14}px"></span>`
    ).join("");
    celebrationTimer = setTimeout(() => {
      $("celebration").innerHTML = "";
    }, 2300);
  }

  /** Gera os cartões da biblioteca de teoria a partir do conteúdo do jogo. */
  function renderTheory(theory) {
    $("theory-cards").innerHTML = theory
      .map(
        ({ symbol, title, text, example }, index) =>
          `<article class="info-card theory-card" style="--i:${index}"><span class="symbol" aria-hidden="true">${escapeHTML(symbol)}</span><h2>${escapeHTML(title)}</h2><p>${escapeHTML(text)}</p><small>${escapeHTML(example)}</small></article>`
      )
      .join("");
  }

  SD.render = {
    renderCase,
    renderTheory,
    renderResults,
    renderScore,
    renderCaseValue,
    renderTimer,
    announceTimeWarning,
    syncInput,
    markFields,
    markValidation,
    lockCase,
    getVisibleField,
    showHints,
    renderHintDialog,
    highlightRegion,
    stampCase,
    showExplanation,
    celebrate,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
