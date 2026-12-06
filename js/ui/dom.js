/**
 * Utilitários de DOM compartilhados pela interface.
 * Mantém aqui as operações repetidas de seleção, escape, feedback e foco.
 */
(function (root) {
  "use strict";

  const SD = (root.SD = root.SD || {});

  const $ = (id) => document.getElementById(id);
  const $$ = (selector, context = document) => context.querySelectorAll(selector);

  /** Converte caracteres especiais em entidades para inserir texto com segurança no HTML. */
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

  /** Atualiza a mensagem de status e troca a classe visual de erro ou sucesso. */
  function setFeedback(message, mode) {
    const feedback = $("feedback");
    feedback.textContent = message;
    feedback.className = `feedback ${mode || ""}`.trim();
    SD.motion?.replay(feedback, "flash");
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

  /** Permite focar um título sem colocá-lo na ordem normal de tabulação. */
  function focusHeading(element) {
    if (!element) return false;
    element.setAttribute("tabindex", "-1");
    element.focus({ preventScroll: true });
    return document.activeElement === element;
  }

  /** Move o foco para o título principal da tela recém-exibida. */
  function focusScreenHeading(screenName) {
    const screen = $(`${screenName}-screen`);
    return focusHeading(screen?.querySelector("h1"));
  }

  /** Leva o foco e a rolagem até a explicação que acabou de aparecer. */
  function focusExplanation() {
    const explanation = $("explanation");
    const heading = $("explanation-title");
    if (!explanation || !heading) return false;
    explanation.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    return focusHeading(heading);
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
    focusScreenHeading,
    focusExplanation,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
