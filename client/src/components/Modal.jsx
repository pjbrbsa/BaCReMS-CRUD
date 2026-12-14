import { useEffect, useRef } from "react";

function Modal({
  isOpen,
  title,
  description,
  onClose,
  closeDisabled = false,
  children,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      // Restore the page scroll and the button that opened the dialog.
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) closeButtonRef.current?.focus();
  }, [isOpen, title]);

  if (!isOpen) return null;

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!closeDisabled) onClose();
      return;
    }

    if (event.key !== "Tab") return;
    // Wrap keyboard focus at the first and last dialog controls.
    const focusable = dialogRef.current?.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable?.length) {
      event.preventDefault();
      dialogRef.current?.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const focusIsInside = dialogRef.current?.contains(document.activeElement);
    if (
      event.shiftKey &&
      (document.activeElement === first || !focusIsInside)
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || !focusIsInside)
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose();
      }}
    >
      <section
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby={description ? "modal-description" : undefined}
        tabIndex="-1"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <header className="modal-header">
          <div>
            <h2 id="modal-title">{title}</h2>
            {description && (
              <p className="modal-description" id="modal-description">
                {description}
              </p>
            )}
          </div>
          <button
            className="modal-close"
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label="Close dialog"
            ref={closeButtonRef}
          >
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export default Modal;
