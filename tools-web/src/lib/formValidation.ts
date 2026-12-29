/**
 * Sincronización ARIA accesible para validación después de interacción (:user-invalid)
 * siguiendo la guía `validate-input-after-interaction`.
 */
export function setupAccessibleValidation(root: ParentNode = document): () => void {
  if (typeof document === 'undefined') return () => {};

  const linkError = (el: HTMLElement, shown: boolean) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer: number | undefined;
  let announcedField: HTMLElement | undefined;

  const spokenText = (node: HTMLElement): string => {
    const copy = node.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return (copy.textContent || '').replace(/\s+/g, ' ').trim();
  };

  const announceError = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const error = document.getElementById(errorId);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    window.clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = window.setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports?.('selector(:user-invalid)');
  const flagged = new WeakSet<Element>();
  const announced = new WeakSet<Element>();
  const dirtyState = new WeakMap<Element, { interacted: boolean; blurred: boolean }>();

  const syncControl = (el: EventTarget | null, announce = false) => {
    if (
      !(
        el instanceof HTMLInputElement ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLTextAreaElement
      )
    ) {
      return;
    }
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        window.clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  root.querySelectorAll('input, select, textarea').forEach((el) => syncControl(el));

  const onBlur = (e: Event) => {
    const target = e.target;
    if (!supportsUserInvalid && target instanceof HTMLElement && 'checkValidity' in target) {
      const state = dirtyState.get(target) || { interacted: false, blurred: false };
      state.blurred = true;
      dirtyState.set(target, state);
      if (state.interacted) {
        const valid = (target as HTMLInputElement).validity.valid;
        target.classList.toggle('user-invalid-fallback', !valid);
        target.classList.toggle('user-valid-fallback', valid);
      }
    }
    syncControl(target, true);
  };

  const onInput = (e: Event) => {
    const target = e.target;
    if (!supportsUserInvalid && target instanceof HTMLInputElement) {
      const state = dirtyState.get(target) || { interacted: false, blurred: false };
      state.interacted = true;
      dirtyState.set(target, state);
      if (state.blurred) {
        const valid = target.validity.valid;
        target.classList.toggle('user-invalid-fallback', !valid);
        target.classList.toggle('user-valid-fallback', valid);
      }
    }
    if (target instanceof HTMLElement && target.hasAttribute('aria-invalid')) {
      syncControl(target);
    }
  };

  const onChange = (e: Event) => syncControl(e.target, true);

  const onInvalid = (e: Event) => {
    const target = e.target;
    if (target instanceof HTMLElement) {
      if (!supportsUserInvalid) {
        dirtyState.set(target, { interacted: true, blurred: true });
        target.classList.add('user-invalid-fallback');
        target.classList.remove('user-valid-fallback');
      }
      announced.add(target);
      syncControl(target);
    }
  };

  root.addEventListener('blur', onBlur, true);
  root.addEventListener('input', onInput, true);
  root.addEventListener('change', onChange, true);
  root.addEventListener('invalid', onInvalid, true);

  return () => {
    window.clearTimeout(announceTimer);
    root.removeEventListener('blur', onBlur, true);
    root.removeEventListener('input', onInput, true);
    root.removeEventListener('change', onChange, true);
    root.removeEventListener('invalid', onInvalid, true);
    announcer.remove();
  };
}
