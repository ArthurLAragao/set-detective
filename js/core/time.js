/** Formata o cronômetro das missões e a contagem regressiva do desafio. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SD = root.SD || {};
    root.SD.time = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /** Formata o tempo decorrido em mm:ss, arredondando para baixo. */
  function formatDuration(ms) {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  /** Formata o tempo restante em mm:ss, arredondando para cima para não antecipar o fim. */
  function formatCountdown(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }

  return { formatDuration, formatCountdown };
});
