import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
};

function Modal({ isOpen, onClose, children }: ModalProps) {
  // Close when the Escape key is pressed
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return createPortal(
    // The overlay: fades the background and catches outside clicks
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? "auto" : "none",
        transition: "opacity 200ms ease",
        zIndex: 1000,
      }}
    >
      {/* The popup itself: stopPropagation keeps clicks inside from closing it */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface-background)",
          color: "var(--text-color)",
          padding: "24px",
          borderRadius: "8px",
          maxWidth: "90vw",
          maxHeight: "90vh",
          overflow: "auto",
          transform: isOpen ? "scale(1)" : "scale(0.95)",
          transition: "transform 200ms ease",
        }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export default Modal;