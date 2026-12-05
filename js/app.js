/** Orquestra telas, sessão, cronômetro e eventos do Set Detective. */
(() => {
  "use strict";

  const SD = window.SD;
  const { $, setFeedback, scrollToTop, focusMain } = SD.dom;
  const { MISSIONS, CONTEXTS, THEORY } = SD.data;
  const session = SD.session.createSession({ missions: MISSIONS, contexts: CONTEXTS });
  const app = { screen: "start", returnScreen: "start", values: {} };

  const clock = SD.clock.createClock({
    onTick: (snapshot) => SD.render.renderTimer(snapshot),
    onExpire: () => handleTimeout(),
  });

  const help = SD.dialogs.createDialogController({
    dialog: $("help-dialog"),
    onOpen: () => clock.pause(),
    onClose: () => {
      if (app.screen === "game" && !session.state.resolved) clock.start();
    },
  });

  const current = () => session.currentProblem();
  const isChallenge = () => session.isChallenge();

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
    focusMain();
    if (name === "game" && !session.state.resolved && !help.isOpen()) clock.start();
  }

  function prepareCase() {
    app.values = {};
    const challenge = isChallenge();
    clock.reset({
      mode: challenge ? "down" : "up",
      duration: challenge ? SD.math.TIMING.challengeDurationMs : 0,
    });
    SD.render.renderCase(current(), session.state, challenge);
    SD.render.renderTimer(clock.getSnapshot());
  }

  function begin() {
    session.begin();
    prepareCase();
    showScreen("game");
  }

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
    setFeedback(
      `Tempo esgotado. A resposta correta é ${problem.question.answer}. Veja como chegar a ela na explicação abaixo.`,
      "error"
    );
    SD.render.showExplanation(problem, session.state.stage, "Toda pista ensina alguma coisa.");
  }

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
      SD.render.lockCase();
      setFeedback(
        `Caso resolvido! +${result.points} pontos. Você encontrou todas as regiões sem repetir ninguém. A explicação está logo abaixo do mapa.`,
        "success"
      );
      SD.render.showExplanation(problem, session.state.stage, "Uma contagem impecável.");
      SD.render.celebrate();
      return;
    }

    setFeedback(SD.feedback.buildMissionFeedback(problem, diagnosis), "error");
    SD.render.getVisibleField(diagnosis.wrong[0])?.focus({ preventScroll: true });
  }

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
    setFeedback(
      diagnosis.correct
        ? "Dedução correta! +100 pontos. Confira a explicação e avance para o próximo caso."
        : `Essa dedução não fechou. A resposta correta é ${problem.question.answer}. Veja como chegar a ela na explicação abaixo.`,
      diagnosis.correct ? "success" : "error"
    );
    SD.render.showExplanation(
      problem,
      session.state.stage,
      diagnosis.correct ? "Mais um mistério resolvido." : "Toda pista ensina alguma coisa."
    );
    if (diagnosis.correct) SD.render.celebrate();
  }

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

  function hint() {
    if (app.screen !== "game" || session.state.resolved) return;
    const count = session.useHint();
    if (!count) return;
    SD.render.showHint(current(), count, isChallenge());
  }

  function results() {
    clock.pause();
    session.finish();
    const summary = SD.scoring.buildResultsSummary(session.state);
    SD.render.renderResults(summary);
    showScreen("results");
    SD.render.celebrate();
  }

  function next() {
    if (app.screen !== "game" || !session.state.resolved) return;
    const transition = session.advance();
    if (transition.done) {
      results();
      return;
    }
    prepareCase();
    scrollToTop();
    focusMain();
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

  document.addEventListener("visibilitychange", () => {
    if (document.hidden || app.screen !== "game" || !clock.isRunning()) return;
    clock.refresh();
    if (isChallenge() && clock.getSnapshot().remainingMs <= 0) handleTimeout();
  });
  window.addEventListener("pagehide", () => clock.pause());
  window.addEventListener("pageshow", () => {
    if (app.screen === "game" && !help.isOpen() && !session.state.resolved) {
      clock.start();
    }
  });

  SD.render.renderTheory(THEORY);
})();
