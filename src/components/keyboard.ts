import type { KeyboardEvent } from 'react';

// For single-line inputs inside a form: Enter (the blue check on the iOS
// keyboard) closes the keyboard instead of submitting the form. Without this,
// the browser submits implicitly and the form saves and closes while the user
// still wants to review the other fields. Saving happens only through the
// Opslaan button.
//
// Not for <textarea> (Enter is a new line there), date inputs or choice
// buttons, which have their own keyboard behaviour.
export function blurOnEnter(event: KeyboardEvent<HTMLInputElement>): void {
  // Enter that confirms an IME composition (e.g. a suggested word) is left alone.
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.blur();
}
