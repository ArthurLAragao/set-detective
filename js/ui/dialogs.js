/**
 * Controla os diálogos nativos de ajuda e dica.
 * Os retornos de abertura e fechamento são usados pelo app para pausar e
 * retomar o relógio da partida.
 */
(function (root) {
  "use strict";

  const SD = (root.SD = root.SD || {});

  function createDialogController({ dialog, onOpen = () => {}, onClose = () => {} }) {
    /** Abre o diálogo como modal e avisa o app para pausar o relógio. */
    function open() {
      if (!dialog || dialog.open) return false;
      onOpen();
      dialog.showModal();
      return true;
    }

    /** Fecha o diálogo; o evento nativo dispara a retomada configurada. */
    function close() {
      if (!dialog || !dialog.open) return false;
      dialog.close();
      return true;
    }

    dialog?.addEventListener("close", onClose);

    return {
      open,
      close,
      isOpen: () => Boolean(dialog?.open),
    };
  }

  SD.dialogs = { createDialogController };
})(typeof globalThis !== "undefined" ? globalThis : this);
