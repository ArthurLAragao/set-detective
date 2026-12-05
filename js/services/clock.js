/**
 * Cronômetro baseado em timestamps reais.
 * O intervalo apenas atualiza a tela; o prazo é conferido com Date.now().
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../core/time.js"));
  } else {
    root.SD = root.SD || {};
    root.SD.clock = factory(root.SD.time);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (time) {
  "use strict";

  const { formatDuration, formatCountdown } = time;
  const WARNING_MS = 10000;

  function createClock({
    now = () => Date.now(),
    onTick = () => {},
    onExpire = () => {},
    onWarning = () => {},
    intervalMs = 200,
    setIntervalFn = setInterval,
    clearIntervalFn = clearInterval,
  } = {}) {
    let mode = "up";
    let durationMs = 0;
    let elapsedMs = 0;
    let remainingMs = 0;
    let startedAt = 0;
    let deadline = 0;
    let running = false;
    let intervalId = null;
    let expired = false;
    let warningSent = false;
    let lastKey = "";

    function clearTimer() {
      if (intervalId !== null) {
        clearIntervalFn(intervalId);
        intervalId = null;
      }
    }

    function snapshot() {
      const current = now();
      const liveElapsed = running && mode === "up" ? elapsedMs + (current - startedAt) : elapsedMs;
      const liveRemaining =
        mode === "down" ? Math.max(0, running ? deadline - current : remainingMs) : 0;
      return {
        mode,
        running,
        durationMs,
        elapsedMs: Math.max(0, Math.round(liveElapsed)),
        remainingMs: Math.max(0, Math.round(liveRemaining)),
        display: mode === "down" ? formatCountdown(liveRemaining) : formatDuration(liveElapsed),
        urgent: mode === "down" && liveRemaining <= WARNING_MS,
        progress: durationMs > 0 ? Math.max(0, liveRemaining / durationMs) : 0,
      };
    }

    function finishExpired(snap) {
      if (expired) return;
      expired = true;
      running = false;
      remainingMs = 0;
      clearTimer();
      onExpire(snap);
    }

    function emit(force = false) {
      const snap = snapshot();
      const key = `${snap.display}|${snap.urgent}|${snap.running}`;
      if (force || key !== lastKey) {
        lastKey = key;
        onTick(snap);
      }
      if (snap.mode === "down" && snap.running && snap.remainingMs <= 0) {
        finishExpired(snap);
        return;
      }
      if (
        snap.mode === "down" &&
        snap.running &&
        !warningSent &&
        snap.remainingMs <= WARNING_MS &&
        snap.remainingMs > 0
      ) {
        warningSent = true;
        onWarning(snap);
      }
    }

    function start() {
      if (running || expired) return;
      if (mode === "down" && remainingMs <= 0) return;
      startedAt = now();
      if (mode === "down") deadline = startedAt + remainingMs;
      running = true;
      emit(true);
      if (running && !expired) {
        intervalId = setIntervalFn(() => emit(), intervalMs);
      }
    }

    function pause() {
      if (!running) return;
      const current = now();
      if (mode === "down") remainingMs = Math.max(0, deadline - current);
      else elapsedMs += current - startedAt;
      running = false;
      clearTimer();
      const snap = snapshot();
      lastKey = `${snap.display}|${snap.urgent}|${snap.running}`;
      onTick(snap);
      if (mode === "down" && remainingMs <= 0) finishExpired(snap);
    }

    /** Reinicia sem disparar callbacks de expiração do caso anterior. */
    function reset({ mode: nextMode = "up", duration = 0 } = {}) {
      clearTimer();
      mode = nextMode === "down" ? "down" : "up";
      durationMs = Math.max(0, Number(duration) || 0);
      elapsedMs = 0;
      remainingMs = mode === "down" ? durationMs : 0;
      startedAt = 0;
      deadline = 0;
      running = false;
      expired = false;
      warningSent = false;
      lastKey = "";
      emit(true);
    }

    /** Confere o prazo após a aba voltar ao primeiro plano. */
    function refresh() {
      emit();
    }

    function getElapsedMs() {
      if (!running || mode !== "up") return elapsedMs;
      return elapsedMs + (now() - startedAt);
    }

    function stop() {
      clearTimer();
      running = false;
      expired = true;
    }

    return {
      start,
      pause,
      reset,
      refresh,
      stop,
      getElapsedMs,
      getSnapshot: snapshot,
      isRunning: () => running,
    };
  }

  return { createClock, formatDuration, formatCountdown, WARNING_MS };
});
