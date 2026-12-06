/**
 * Orquestra a aplicação: liga estado, relógio, renderização e eventos do
 * navegador. É a única camada que conhece todas as outras ao mesmo tempo.
 */
(() => {
  "use strict";

  const SD = window.SD;
  const { $, setFeedback, scrollToTop, focusScreenHeading, focusExplanation } = SD.dom;
  const { MISSIONS, CONTEXTS, THEORY } = SD.data;
  const session = SD.session.createSession({ missions: MISSIONS, contexts: CONTEXTS });
  const app = { screen: "start", returnScreen: "start", values: {} };

  const clock = SD.clock.createClock({
    onTick: (snapshot) => SD.render.renderTimer(snapshot),
    onWarning: () => SD.render.announceTimeWarning(),
    onExpire: () => handleTimeout(),
  });

  const help = SD.dialogs.createDialogController({
    dialog: $("help-dialog"),
    onOpen: () => clock.pause(),
    onClose: () => {
      if (app.screen === "game" && !session.state.resolved) clock.start();
    },
  });

  const hintDialog = SD.dialogs.createDialogController({
    dialog: $("hint-dialog"),
    onOpen: () => clock.pause(),
    onClose: () => {
      if (app.screen === "game" && !session.state.resolved) clock.start();
    },
  });

  const current = () => session.currentProblem();
  const isChallenge = () => session.isChallenge();

  /**
   * Valor exibido no topo: no desafio é fixo; na missão, diminui conforme
   * erros e dicas, respeitando o piso de 100 pontos.
   */
  const currentCaseValue = () =>
    isChallenge()
      ? SD.math.SCORE.challenge
      : SD.math.missionPoints(session.state.errors, session.state.hintCount);

  /** Redesenha as dicas abertas quando um novo erro altera o valor do caso. */
  function refreshHints() {
    if (session.state.hintCount > 0) {
      SD.render.showHints(current(), session.state.hintCount, isChallenge(), currentCaseValue());
    }
  }

  /** Espera o próximo quadro para focar a área de dicas já visível. */
  function focusHintArea() {
    requestAnimationFrame(() => $("hint-area").focus({ preventScroll: true }));
  }

  /**
   * Alterna a tela visível, pausa o relógio ao sair do jogo e move o foco para
   * o título da nova tela. Ao voltar ao jogo, retoma o tempo se o caso está aberto.
   */
  function showScreen(name, remember = false) {
    if (remember && app.screen !== "how" && app.screen !== "theory") {
      app.returnScreen = app.screen;
    }
    if (app.screen === "game" && name !== "game") clock.pause();
    app.screen = name;
    document.querySelectorAll(".screen").forEach((screen) => {
      screen.hidden = screen.id !== `${name}-screen`;
    });

    if (name === "start") {
      $("play-button").innerHTML =
        `${session.state.active && !session.state.finished ? "Continuar investigação" : "Jogar"} <span aria-hidden="true">↗</span>`;
      $("restart-button").hidden = !session.state.active || session.state.finished;
    }

    scrollToTop();
    focusScreenHeading(name);
    if (name === "game" && !session.state.resolved && !help.isOpen() && !hintDialog.isOpen()) {
      clock.start();
    }
  }

  /**
   * Prepara o caso atual: limpa valores, escolhe a duração do relógio e
   * redesenha a tela antes de liberar a interação.
   */
  function prepareCase() {
    app.values = {};
    const challenge = isChallenge();
    const problem = current();
    const duration = challenge ? SD.math.challengeDurationMsFor(problem.count) : 0;
    clock.reset({ mode: challenge ? "down" : "up", duration });
    SD.render.renderCase(problem, session.state, challenge, duration);
    SD.render.renderTimer(clock.getSnapshot());
  }

  /** Começa uma partida do zero e abre a primeira missão. */
  function begin() {
    session.begin();
    prepareCase();
    showScreen("game");
  }

  /** Encerra o desafio sem resposta, registra o tempo esgotado e revela a explicação. */
  function handleTimeout() {
    if (app.screen !== "game" || !isChallenge() || session.state.resolved) return;
    clock.pause();
    const result = session.recordChallengeTimeout();
    if (!result) return;
    const problem = current();
    SD.render.markFields(["final"], ["final"]);
    SD.render.renderTimer(clock.getSnapshot());
    SD.render.lockCase();
    SD.render.renderScore(session.state.score);
    SD.render.stampCase("Tempo esgotado", "error");
    setFeedback(SD.feedback.buildChallengeFeedback({ timedOut: true }), "error");
    SD.render.showExplanation(problem, session.state.stage, "Toda pista ensina alguma coisa.");
    focusExplanation();
  }

  /**
   * Verifica todas as regiões da missão.
   * Entrada vazia ou malformada bloqueia sem penalidade; uma tentativa válida
   * errada desconta pontos, e o acerto encerra o caso com explicação.
   */
  function verifyMission(problem) {
    const diagnosis = SD.feedback.diagnoseMission(problem, app.values);
    if (!diagnosis.valid) {
      const first = SD.render.markValidation(diagnosis);
      setFeedback(SD.feedback.buildValidationMessage(problem, diagnosis), "error");
      SD.render.getVisibleField(first)?.focus({ preventScroll: true });
      return;
    }

    const result = session.recordMissionAttempt(diagnosis, clock.getElapsedMs());
    SD.render.markFields(diagnosis.wrong, [...SD.math.keysFor(problem.count), "union"]);

    if (result.correct) {
      clock.pause();
      SD.render.renderScore(session.state.score);
      SD.render.renderCaseValue(currentCaseValue(), false);
      SD.render.lockCase();
      SD.render.stampCase("Resolvido", "success");
      setFeedback(
        `Caso resolvido! +${result.points} pontos. Você encontrou todas as regiões sem repetir ninguém. A explicação está logo abaixo do mapa.`,
        "success"
      );
      SD.render.showExplanation(problem, session.state.stage, "Uma contagem impecável.");
      focusExplanation();
      SD.render.celebrate();
      return;
    }

    SD.render.renderCaseValue(currentCaseValue(), false);
    refreshHints();
    setFeedback(SD.feedback.buildMissionFeedback(problem, diagnosis), "error");
    SD.render.getVisibleField(diagnosis.wrong[0])?.focus({ preventScroll: true });
  }

  /**
   * Avalia a pergunta final do desafio. Qualquer resposta válida encerra o
   * caso, certa ou errada, porque o desafio permite apenas uma tentativa.
   */
  function verifyChallenge(problem) {
    const diagnosis = SD.feedback.diagnoseChallenge(problem, app.values.final);
    if (!diagnosis.valid) {
      const first = SD.render.markValidation(diagnosis);
      setFeedback(SD.feedback.buildChallengeInvalidMessage(problem), "error");
      SD.render.getVisibleField(first)?.focus({ preventScroll: true });
      return;
    }

    session.recordChallengeAttempt(diagnosis);
    clock.pause();
    SD.render.markFields(diagnosis.correct ? [] : ["final"], ["final"]);
    SD.render.lockCase();
    SD.render.renderScore(session.state.score);
    SD.render.stampCase(
      diagnosis.correct ? "Resolvido" : "Revisar",
      diagnosis.correct ? "success" : "error"
    );
    setFeedback(
      SD.feedback.buildChallengeFeedback({ correct: diagnosis.correct }),
      diagnosis.correct ? "success" : "error"
    );
    SD.render.showExplanation(
      problem,
      session.state.stage,
      diagnosis.correct ? "Mais um mistério resolvido." : "Toda pista ensina alguma coisa."
    );
    focusExplanation();
    if (diagnosis.correct) SD.render.celebrate();
  }

  /** Encaminha a verificação para missão ou desafio, tratando antes o tempo esgotado. */
  function verify() {
    if (app.screen !== "game" || session.state.resolved) return;
    const snapshot = clock.getSnapshot();
    if (isChallenge() && snapshot.remainingMs <= 0) {
      handleTimeout();
      return;
    }
    const problem = current();
    if (isChallenge()) verifyChallenge(problem);
    else verifyMission(problem);
  }

  /**
   * Abre a confirmação de dica ou, se todas já foram liberadas, apenas
   * reapresenta o conteúdo sem cobrar novamente.
   */
  function hint() {
    if (app.screen !== "game" || session.state.resolved) return;
    const problem = current();
    if (session.state.hintCount >= problem.hints.length) {
      SD.render.showHints(problem, session.state.hintCount, isChallenge(), currentCaseValue());
      focusHintArea();
      return;
    }

    const challenge = isChallenge();
    const before = currentCaseValue();
    const after = challenge
      ? SD.math.SCORE.challenge
      : SD.math.missionPoints(session.state.errors, session.state.hintCount + 1);
    SD.render.renderHintDialog(problem, {
      challenge,
      count: session.state.hintCount + 1,
      cost: SD.math.SCORE.missionHintPenalty,
      before,
      after,
    });
    hintDialog.open();
  }

  /** Confirma a compra da dica, atualiza o valor do caso e exibe as dicas. */
  function confirmHint() {
    if (app.screen !== "game" || session.state.resolved) {
      hintDialog.close();
      return;
    }
    const problem = current();
    const count = session.revealHint();
    hintDialog.close();
    if (!count) return;
    SD.render.renderCaseValue(currentCaseValue(), isChallenge());
    SD.render.showHints(problem, count, isChallenge(), currentCaseValue());
    focusHintArea();
  }

  /** Encerra o relógio, consolida a partida e abre o relatório final. */
  function results() {
    clock.pause();
    session.finish();
    const summary = SD.scoring.buildResultsSummary(session.state);
    SD.render.renderResults(summary);
    showScreen("results");
    SD.render.celebrate();
  }

  /** Avança somente depois de um caso resolvido; o último passo abre o relatório. */
  function next() {
    if (app.screen !== "game" || !session.state.resolved) return;
    const transition = session.advance();
    if (transition.done) {
      results();
      return;
    }
    prepareCase();
    scrollToTop();
    focusScreenHeading("game");
    clock.start();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button || button.disabled) return;
    switch (button.dataset.action) {
      case "play":
        session.state.active && !session.state.finished ? showScreen("game") : begin();
        break;
      case "restart":
        begin();
        break;
      case "home":
        showScreen("start");
        break;
      case "how":
        showScreen("how", true);
        break;
      case "theory":
        showScreen("theory", true);
        break;
      case "back":
        showScreen(app.returnScreen);
        break;
      case "verify":
        verify();
        break;
      case "hint":
        hint();
        break;
      case "next":
        next();
        break;
      case "help":
        if (app.screen === "game") help.open();
        break;
      case "close-help":
        help.close();
        break;
      case "confirm-hint":
        confirmHint();
        break;
      case "cancel-hint":
        hintDialog.close();
        break;
      default:
        break;
    }
  });

  $("answer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    verify();
  });
  $("venn").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      verify();
    }
  });
  $("union-slot").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      verify();
    }
  });
  $("game-screen").addEventListener("input", (event) => {
    if (event.target.matches("input[data-region]")) {
      SD.render.syncInput(event.target, app.values);
    }
  });

  // Campo em foco ou linha sob o ponteiro acende a região correspondente no diagrama.
  const regionKeyOf = (target) =>
    target.closest?.("[data-region]")?.dataset.region ||
    target.closest?.(".answer-row")?.dataset.row ||
    null;
  $("game-screen").addEventListener("focusin", (event) => {
    const key = regionKeyOf(event.target);
    if (key) SD.render.highlightRegion(key, true);
  });
  $("game-screen").addEventListener("focusout", (event) => {
    if (regionKeyOf(event.target)) SD.render.highlightRegion(null, false);
  });
  ["answer-fields", "venn"].forEach((id) => {
    $(id).addEventListener("pointerover", (event) => {
      const key = regionKeyOf(event.target);
      if (key) SD.render.highlightRegion(key, true);
    });
    $(id).addEventListener("pointerleave", () => {
      const focused = regionKeyOf(document.activeElement || document.body);
      SD.render.highlightRegion(focused, Boolean(focused));
    });
  });

  // Ao voltar de uma aba em segundo plano, recalcula o prazo antes de continuar.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || app.screen !== "game" || !clock.isRunning()) return;
    clock.refresh();
    if (isChallenge() && clock.getSnapshot().remainingMs <= 0) handleTimeout();
  });
  window.addEventListener("pagehide", () => clock.pause());
  window.addEventListener("pageshow", () => {
    if (
      app.screen === "game" &&
      !help.isOpen() &&
      !hintDialog.isOpen() &&
      !session.state.resolved
    ) {
      clock.start();
    }
  });

  SD.render.renderTheory(THEORY);
})();
