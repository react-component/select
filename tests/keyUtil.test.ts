import { KeyCode } from '@rc-component/util';
import { getKeyCode, getNextActiveIndex, isValidateOpenKey } from '../src/utils/keyUtil';

describe('getNextActiveIndex', () => {
  it.each([
    [-1, -1, -1],
    [-1, 1, 0],
    [0, -1, -1],
    [0, 1, 1],
    [1, -1, 0],
    [1, 1, 2],
    [2, -1, 1],
    [2, 1, 3],
  ])('starts scanning from %i with offset %i at %i', (activeIndex, offset, expected) => {
    expect(getNextActiveIndex(activeIndex, offset)).toBe(expected);
  });
});

describe('getKeyCode', () => {
  it.each([
    ['ArrowDown', KeyCode.DOWN],
    ['ArrowUp', KeyCode.UP],
    ['ArrowLeft', KeyCode.LEFT],
    ['ArrowRight', KeyCode.RIGHT],
    ['Enter', KeyCode.ENTER],
    ['Tab', KeyCode.TAB],
    ['Escape', KeyCode.ESC],
    ['n', KeyCode.N],
    ['N', KeyCode.N],
    ['p', KeyCode.P],
    ['P', KeyCode.P],
  ])('handles %s without deprecated numeric fields', (key, expected) => {
    expect(getKeyCode({ key, which: 0, keyCode: 0 })).toBe(expected);
  });

  it.each([KeyCode.DOWN, KeyCode.ENTER, KeyCode.N, KeyCode.SEMICOLON, KeyCode.WIN_IME])(
    'retains legacy code %i',
    (which) => {
      expect(getKeyCode({ which })).toBe(which);
      expect(getKeyCode({ keyCode: which })).toBe(which);
    },
  );

  it('does not treat composition Enter as selection', () => {
    expect(getKeyCode({ key: 'Enter', which: KeyCode.WIN_IME })).toBe(KeyCode.WIN_IME);
    expect(getKeyCode({ key: 'Enter', keyCode: KeyCode.WIN_IME })).toBe(KeyCode.WIN_IME);
  });

  it('keeps layout-dependent native codes', () => {
    expect(getKeyCode({ key: 'ö', which: KeyCode.SEMICOLON })).toBe(KeyCode.SEMICOLON);
    expect(getKeyCode({ key: '+', which: KeyCode.NUM_PLUS })).toBe(KeyCode.NUM_PLUS);
  });

  it.each(['ArrowDown', 'ArrowUp', 'Enter', 'Escape'])(
    'skips the key fallback for composing %s',
    (key) => {
      expect(getKeyCode({ key, which: 0, keyCode: 0 }, true)).toBe(0);
    },
  );

  it('keeps legacy codes during composition', () => {
    expect(getKeyCode({ key: 'ArrowDown', which: KeyCode.WIN_IME }, true)).toBe(KeyCode.WIN_IME);
    expect(getKeyCode({ key: 'Enter', which: KeyCode.ENTER }, true)).toBe(KeyCode.ENTER);
  });
});

describe('key-only popup opening', () => {
  it.each([
    'ArrowDown',
    'Enter',
    ' ',
    'a',
    'N',
    'P',
    'Delete',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'F13',
    'Process',
    'Dead',
    '中',
    '(',
    'toString',
  ])('allows %s', (key) => {
    expect(isValidateOpenKey(getKeyCode({ key }))).toBeTruthy();
  });

  it.each([
    '',
    'Unidentified',
    'Escape',
    'Shift',
    'Backspace',
    'Tab',
    'Alt',
    'Meta',
    'Control',
    ';',
    ':',
    '=',
    '+',
    'CapsLock',
    'ContextMenu',
    'ArrowUp',
    'ArrowLeft',
    'ArrowRight',
    ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`),
  ])('does not open for %s', (key) => {
    expect(isValidateOpenKey(getKeyCode({ key }))).toBeFalsy();
  });

  it('does not open for an empty autofill event', () => {
    expect(isValidateOpenKey(getKeyCode({}))).toBeFalsy();
  });

  it('does not interpret printable punctuation as navigation', () => {
    expect(getKeyCode({ key: '(' })).not.toBe(KeyCode.DOWN);
    expect(getKeyCode({ key: '%' })).not.toBe(KeyCode.LEFT);
  });
});
