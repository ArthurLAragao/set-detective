/** Reúne os cálculos usados no relatório final da partida. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./time.js"));
  } else {
    root.SD = root.SD || {};
    root.SD.scoring = factory(root.SD.time);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (time) {
  "use strict";

  const { formatDuration } = time;

  /** Calcula a precisão em porcentagem; sem tentativas, retorna zero. */
  function accuracy(attempts, hits) {
    return attempts ? Math.round((hits / attempts) * 100) : 0;
  }

  /** Escolhe a melhor missão por pontos e, em caso de empate, pelo menor tempo. */
  function bestMission(missions) {
    return [...missions].sort((a, b) => b.points - a.points || a.time - b.time)[0] || null;
  }

  /** Consolida o estado da sessão em dados prontos para a tela de resultados. */
  function buildResultsSummary(state) {
    const finalAccuracy = accuracy(state.attempts, state.hits);
    const best = bestMission(state.completedMissions);
    const finalHits = state.completedChallenges.filter((item) => item.correct).length;
    const personalMessage =
      finalHits === 5 && finalAccuracy >= 80
        ? "Olhar de mestre, detetive! Você acertou os cinco casos finais e mostrou precisão nas deduções. Os conjuntos não escondem mais nada de você."
        : finalHits >= 3
          ? `Boa investigação, detetive! Você resolveu ${finalHits} dos 5 casos finais. Seu ponto forte foi ${best?.title || "a investigação"}. Continue praticando as interseções para ganhar ainda mais precisão.`
          : `Você concluiu as três missões e enfrentou todos os casos, detetive. Sua melhor missão foi ${best?.title || "a investigação"}. Revise as explicações, comece pelo centro do diagrama e tente superar sua pontuação!`;

    return {
      score: state.score,
      accuracy: finalAccuracy,
      finalHits,
      best,
      personalMessage,
      accuracyDetail: `${state.hits} acertos em ${state.attempts} verificações`,
      bestDetail: best
        ? `${best.points} pontos · ${formatDuration(best.time)}`
        : "Nenhuma missão concluída",
      missions: [...state.completedMissions],
      challenges: [...state.completedChallenges],
    };
  }

  return { accuracy, bestMission, buildResultsSummary };
});
