import { KeyCode } from '@rc-component/util';

const keyCodes: Record<string, number> = {
  Escape: KeyCode.ESC,
  Shift: KeyCode.SHIFT,
  Backspace: KeyCode.BACKSPACE,
  Tab: KeyCode.TAB,
  Alt: KeyCode.ALT,
  Meta: KeyCode.META,
  Control: KeyCode.CTRL,
  ';': KeyCode.SEMICOLON,
  ':': KeyCode.SEMICOLON,
  '=': KeyCode.EQUALS,
  '+': KeyCode.EQUALS,
  CapsLock: KeyCode.CAPS_LOCK,
  ContextMenu: KeyCode.CONTEXT_MENU,
  ArrowUp: KeyCode.UP,
  ArrowDown: KeyCode.DOWN,
  ArrowLeft: KeyCode.LEFT,
  ArrowRight: KeyCode.RIGHT,
  Enter: KeyCode.ENTER,
  n: KeyCode.N,
  N: KeyCode.N,
  p: KeyCode.P,
  P: KeyCode.P,
};

export function getKeyCode(
  event: { key?: string; which?: number; keyCode?: number },
  isComposing = false,
): number {
  // Keep native layout-dependent codes and the IME composition code (229).
  const legacyCode = event.which || event.keyCode;
  if (legacyCode) {
    return legacyCode;
  }

  // Skip the key fallback during IME composition; the input method owns these keys.
  if (isComposing) {
    return 0;
  }

  const { key } = event;
  if (!key || key === 'Unidentified') {
    return 0;
  }

  if (/^F([1-9]|1[0-2])$/.test(key)) {
    return KeyCode.F1 + Number(key.slice(1)) - 1;
  }

  // Other identified keys can open the popup, but do not navigate or select.
  return Object.prototype.hasOwnProperty.call(keyCodes, key) ? keyCodes[key] : -1;
}

export function getNextActiveIndex(activeIndex: number, offset: number): number {
  return activeIndex === -1 && offset < 0 ? -1 : activeIndex + offset;
}

/** keyCode Judgment function */
export function isValidateOpenKey(currentKeyCode: number): boolean {
  return (
    // Undefined for Edge bug:
    // https://github.com/ant-design/ant-design/issues/51292
    currentKeyCode &&
    // Other keys
    ![
      // System function button
      KeyCode.ESC,
      KeyCode.SHIFT,
      KeyCode.BACKSPACE,
      KeyCode.TAB,
      KeyCode.WIN_KEY,
      KeyCode.ALT,
      KeyCode.META,
      KeyCode.WIN_KEY_RIGHT,
      KeyCode.CTRL,
      KeyCode.SEMICOLON,
      KeyCode.EQUALS,
      KeyCode.CAPS_LOCK,
      KeyCode.CONTEXT_MENU,
      // Arrow keys - should not trigger open when navigating in input
      KeyCode.UP,
      // KeyCode.DOWN,
      KeyCode.LEFT,
      KeyCode.RIGHT,
      // F1-F12
      KeyCode.F1,
      KeyCode.F2,
      KeyCode.F3,
      KeyCode.F4,
      KeyCode.F5,
      KeyCode.F6,
      KeyCode.F7,
      KeyCode.F8,
      KeyCode.F9,
      KeyCode.F10,
      KeyCode.F11,
      KeyCode.F12,
    ].includes(currentKeyCode)
  );
}
