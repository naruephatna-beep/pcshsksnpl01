import { useEffect, useId, useRef } from 'react';

const openModalStack: string[] = [];

/**
 * Safely closes ONLY the topmost open modal when pressing Escape,
 * preventing nested modals from closing parent modals simultaneously
 * and blocking dismissal while saving/uploading (`disabled === true`).
 */
export function useModalEscape(
  isOpen: boolean,
  onClose?: () => void,
  disabled: boolean = false
): void {
  const modalId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    openModalStack.push(modalId);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || disabled) return;
      const topId = openModalStack[openModalStack.length - 1];
      if (topId === modalId && onCloseRef.current) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      const idx = openModalStack.lastIndexOf(modalId);
      if (idx !== -1) {
        openModalStack.splice(idx, 1);
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, disabled, modalId]);
}
