/** Pequenos utilitários de DOM compartilhados pela interface. */
(function (root) {
  "use strict";

  const SD = (root.SD = root.SD || {});

  const $ = (id) => document.getElementById(id);
  const $$ = (selector, context = document) => context.querySelectorAll(selector);

  function escapeHTML(text) {
    return String(text).replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[character]
    );
  }

  function formatNumber(value) {
    return Number(value).toLocaleString("pt-BR");
  }

  function setFeedback(message, mode) {
    const feedback = $("feedback");
    feedback.textContent = message;
    feedback.className = `feedback ${mode || ""}`.trim();
  }

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function focusMain() {
    $("main")?.focus({ preventScroll: true });
  }

  SD.dom = {
    $,
    $$,
    escapeHTML,
    formatNumber,
    setFeedback,
    prefersReducedMotion,
    scrollToTop,
    focusMain,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
