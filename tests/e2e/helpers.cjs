const { expect } = require("@playwright/test");
const { makeChallengeSet } = require("../../js/core/challenge.js");
const { CONTEXTS, MISSIONS: MISSION_DATA } = require("../../js/data/content.js");

const MISSIONS = MISSION_DATA.map((mission) => mission.solution);
const CHALLENGE_SEED = 682;

function seededRandom(seed = CHALLENGE_SEED) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const CHALLENGES = makeChallengeSet(seededRandom(), CONTEXTS);

async function installSeed(page, seed = CHALLENGE_SEED) {
  await page.addInitScript((initialSeed) => {
    let state = initialSeed >>> 0;
    Math.random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }, seed);
}

async function startGame(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
}

async function fillRegions(page, values) {
  for (const [key, value] of Object.entries(values)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
}

async function solveMission(page, values, { advance = true } = {}) {
  await fillRegions(page, values);
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  if (advance) await page.locator("#next-button").click();
}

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
