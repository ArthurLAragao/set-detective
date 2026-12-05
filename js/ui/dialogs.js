/** Controla dialogs nativos com callbacks de pausa e retomada. */
(function (root) {
  "use strict";

  const SD = (root.SD = root.SD || {});

  function createDialogController({ dialog, onOpen = () => {}, onClose = () => {} }) {
    function open() {
      if (!dialog || dialog.open) return false;
      onOpen();
      dialog.showModal();
      return true;
    }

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
