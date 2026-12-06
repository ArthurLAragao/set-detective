/**
 * Auxiliares compartilhados pelos testes E2E.
 * A semente fixa torna previsível a ordem dos desafios e permite verificar
 * exatamente a pontuação, a pergunta e o resultado esperados.
 */
const { expect } = require("@playwright/test");
const { makeChallengeSet } = require("../../js/core/challenge.js");
const { CONTEXTS, MISSIONS: MISSION_DATA } = require("../../js/data/content.js");

const MISSIONS = MISSION_DATA.map((mission) => mission.solution);
const CHALLENGE_SEED = 682;

/** Reproduz o mesmo gerador usado por challenge.js para prever os casos. */
function seededRandom(seed = CHALLENGE_SEED) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const CHALLENGES = makeChallengeSet(seededRandom(), CONTEXTS);

/** Substitui Math.random antes da página carregar para fixar a sequência. */
async function installSeed(page, seed = CHALLENGE_SEED) {
  await page.addInitScript((initialSeed) => {
    let state = initialSeed >>> 0;
    Math.random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }, seed);
}

/** Abre a página inicial e inicia uma nova investigação. */
async function startGame(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
}

/** Preenche a primeira cópia visível de cada campo do diagrama. */
async function fillRegions(page, values) {
  for (const [key, value] of Object.entries(values)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
}

/** Resolve uma missão e, por padrão, avança para a próxima etapa. */
async function solveMission(page, values, { advance = true } = {}) {
  await fillRegions(page, values);
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  if (advance) await page.locator("#next-button").click();
}

/** Responde à pergunta final e confirma o feedback de acerto. */
async function solveChallenge(page, answer) {
  await page.locator("#final-answer").fill(String(answer));
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
}

module.exports = {
  CHALLENGE_SEED,
  CHALLENGES,
  MISSIONS,
  fillRegions,
  installSeed,
  seededRandom,
  solveChallenge,
  solveMission,
  startGame,
};
