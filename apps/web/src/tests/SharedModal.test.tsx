import React, { useRef, useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Modal } from '../components/Modal.js';

describe('Shared Modal Component — Accessibility & Lifecycle (Phase 20F.5)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.style.overflow = '';
  });

  it('renders nothing when isOpen is false', () => {
    render(
      <Modal isOpen={false} onClose={vi.fn()} title="Test Modal">
        <p>Modal content</p>
      </Modal>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Modal content')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('renders accessible dialog with default role="dialog", aria-modal="true", and aria-labelledby matching title', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="Account Settings">
        <p>Modal content</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    const heading = screen.getByRole('heading', { level: 2, name: 'Account Settings' });
    expect(heading).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-labelledby', heading.id);
  });

  it('supports role="alertdialog" and ariaDescribedBy for critical confirmations', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title="Confirm Deletion"
        role="alertdialog"
        ariaDescribedBy="modal-description-id"
      >
        <p id="modal-description-id">This action cannot be undone.</p>
      </Modal>,
    );

    const alertdialog = screen.getByRole('alertdialog');
    expect(alertdialog).toBeInTheDocument();
    expect(alertdialog).toHaveAttribute('aria-describedby', 'modal-description-id');
  });

  it('focuses initialFocusRef element when provided', async () => {
    function ModalWithInitialFocus() {
      const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
      return (
        <Modal
          isOpen={true}
          onClose={vi.fn()}
          title="Initial Focus Test"
          initialFocusRef={cancelBtnRef}
          footer={
            <>
              <button type="button" ref={cancelBtnRef} data-testid="cancel-btn">
                Cancel
              </button>
              <button type="button" data-testid="confirm-btn">
                Confirm
              </button>
            </>
          }
        >
          <input type="text" data-testid="text-input" placeholder="Type here" />
        </Modal>
      );
    }

    render(<ModalWithInitialFocus />);

    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByTestId('cancel-btn'));
    });
  });

  it('traps focus on Tab and Shift+Tab cycling', async () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title="Focus Trap Test"
        footer={
          <>
            <button type="button" data-testid="btn-cancel">
              Cancel
            </button>
            <button type="button" data-testid="btn-save">
              Save
            </button>
          </>
        }
      >
        <input type="text" data-testid="input-name" />
      </Modal>,
    );

    const closeBtn = screen.getByRole('button', { name: /close dialog/i });
    const input = screen.getByTestId('input-name');
    const cancelBtn = screen.getByTestId('btn-cancel');
    const saveBtn = screen.getByTestId('btn-save');

    // Initially focus is on first focusable (closeBtn)
    await waitFor(() => {
      expect(document.activeElement).toBe(closeBtn);
    });

    // Tab through elements
    fireEvent.keyDown(window, { key: 'Tab' });
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(window, { key: 'Tab' });
    cancelBtn.focus();
    expect(document.activeElement).toBe(cancelBtn);

    fireEvent.keyDown(window, { key: 'Tab' });
    saveBtn.focus();
    expect(document.activeElement).toBe(saveBtn);

    // Tab from last element wraps back to first
    fireEvent.keyDown(window, { key: 'Tab' });
    await waitFor(() => {
      expect(document.activeElement).toBe(closeBtn);
    });

    // Shift+Tab from first element wraps to last
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    await waitFor(() => {
      expect(document.activeElement).toBe(saveBtn);
    });
  });

  it('dismisses modal on Escape key when preventEscapeClose is false', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Dismissable Modal">
        <p>Body</p>
      </Modal>,
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('prevents Escape key dismissal, backdrop click, and disables close button when preventEscapeClose is true', () => {
    const handleClose = vi.fn();
    render(
      <Modal
        isOpen={true}
        onClose={handleClose}
        title="In-flight Action Modal"
        preventEscapeClose={true}
      >
        <p>Processing request...</p>
      </Modal>,
    );

    // Try Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).not.toHaveBeenCalled();

    // Try Backdrop click
    const backdrop = screen.getByRole('dialog');
    fireEvent.click(backdrop);
    expect(handleClose).not.toHaveBeenCalled();

    // Check header close button is disabled
    const closeBtn = screen.getByRole('button', { name: /close dialog/i });
    expect(closeBtn).toBeDisabled();
    fireEvent.click(closeBtn);
    expect(handleClose).not.toHaveBeenCalled();
  });

  it('dismisses on backdrop click when preventEscapeClose is false', () => {
    const handleClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={handleClose} title="Backdrop Test">
        <p>Body</p>
      </Modal>,
    );

    const backdrop = screen.getByRole('dialog');
    fireEvent.click(backdrop);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('restores focus to triggering element when modal closes', async () => {
    function ModalWithTrigger() {
      const [isOpen, setIsOpen] = useState(false);
      const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

      return (
        <div>
          <button
            type="button"
            data-testid="open-modal-trigger"
            ref={triggerBtnRef}
            onClick={() => setIsOpen(true)}
          >
            Open Modal
          </button>
          <Modal
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            title="Focus Restoration Test"
            triggerRef={triggerBtnRef}
          >
            <p>Modal content</p>
          </Modal>
        </div>
      );
    }

    render(<ModalWithTrigger />);

    const trigger = screen.getByTestId('open-modal-trigger');
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    // Close via close button
    const closeBtn = screen.getByRole('button', { name: /close dialog/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Focus restored to trigger button
    expect(document.activeElement).toBe(trigger);
  });

  it('locks body scroll when open and restores previous overflow on close and unmount', () => {
    document.body.style.overflow = 'auto';

    const { rerender, unmount } = render(
      <Modal isOpen={true} onClose={vi.fn()} title="Scroll Lock Test">
        <p>Body</p>
      </Modal>,
    );

    expect(document.body.style.overflow).toBe('hidden');

    // Rerender as closed
    rerender(
      <Modal isOpen={false} onClose={vi.fn()} title="Scroll Lock Test">
        <p>Body</p>
      </Modal>,
    );

    expect(document.body.style.overflow).toBe('auto');

    // Test unmount cleanup
    rerender(
      <Modal isOpen={true} onClose={vi.fn()} title="Scroll Lock Test">
        <p>Body</p>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });
});
