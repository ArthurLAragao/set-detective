/**
 * Camada de movimento: revelações na rolagem, inclinação do quadro da abertura,
 * contagem animada de números e reinício de animações CSS.
 * Tudo aqui é aprimoramento: sem JavaScript, com movimento reduzido ou sem
 * suporte do navegador, o conteúdo aparece direto no estado final.
 */
(function (root) {
  "use strict";

  const SD = (root.SD = root.SD || {});
  const reducedQuery = root.matchMedia?.("(prefers-reduced-motion: reduce)");
  const finePointerQuery = root.matchMedia?.("(hover: hover) and (pointer: fine)");
  const counters = new WeakMap();

  /** O movimento só é usado quando o usuário não pediu para reduzi-lo. */
  function enabled() {
    return !reducedQuery?.matches;
  }

  /**
   * Anima um número de seu valor atual até o destino.
   * Novas chamadas cancelam a anterior, e o texto final é sempre exato.
   */
  function countTo(element, target, { format = String, duration = 650 } = {}) {
    if (!element) return;
    const end = Number(target) || 0;
    cancelAnimationFrame(counters.get(element) || 0);
    const start = Number(element.dataset.value ?? Number.NaN);
    element.dataset.value = String(end);
    if (!enabled() || !Number.isFinite(start) || start === end) {
      element.textContent = format(end);
      return;
    }
    const startedAt = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = format(Math.round(start + (end - start) * eased));
      if (progress < 1) counters.set(element, requestAnimationFrame(step));
    };
    counters.set(element, requestAnimationFrame(step));
  }

  /** Remove e recoloca uma classe para que a mesma animação CSS rode de novo. */
  function replay(element, className) {
    if (!element) return;
    element.classList.remove(className);
    if (!enabled()) return;
    void element.offsetWidth;
    element.classList.add(className);
  }

  /** Mostra blocos marcados com data-reveal quando entram na tela. */
  function setupReveal() {
    const targets = document.querySelectorAll("[data-reveal]");
    if (!enabled() || !("IntersectionObserver" in root)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.15 }
    );
    targets.forEach((target) => observer.observe(target));
  }

  /**
   * Inclina levemente o quadro da abertura e move a lupa na direção do ponteiro.
   * Só roda com mouse ou trackpad; toque e teclado mantêm a cena estática.
   */
  function setupCaseArtTilt() {
    const hero = document.querySelector(".hero");
    const art = document.querySelector(".case-art");
    if (!hero || !art) return;
    let frame = 0;
    let pointer = { x: 0, y: 0 };

    const apply = () => {
      frame = 0;
      art.style.setProperty("--tilt-x", pointer.x.toFixed(3));
      art.style.setProperty("--tilt-y", pointer.y.toFixed(3));
      hero.style.setProperty("--spot-x", `${((pointer.x + 1) / 2) * 100}%`);
      hero.style.setProperty("--spot-y", `${((pointer.y + 1) / 2) * 100}%`);
    };

    hero.addEventListener("pointermove", (event) => {
      if (!enabled() || !finePointerQuery?.matches) return;
      const rect = hero.getBoundingClientRect();
      pointer = {
        x: Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1)),
        y: Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1)),
      };
      if (!frame) frame = requestAnimationFrame(apply);
    });
    hero.addEventListener("pointerleave", () => {
      pointer = { x: 0, y: 0 };
      if (!frame) frame = requestAnimationFrame(apply);
    });
  }

  /** Liga ou desliga a classe que habilita os estados iniciais das animações. */
  function syncPreference() {
    document.documentElement.classList.toggle("motion-ok", enabled());
  }

  function init() {
    syncPreference();
    reducedQuery?.addEventListener?.("change", syncPreference);
    setupReveal();
    setupCaseArtTilt();
  }

  SD.motion = { enabled, countTo, replay };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
