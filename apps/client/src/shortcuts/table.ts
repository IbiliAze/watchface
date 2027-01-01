const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);

/** How the command key is written on this computer. */
export const MOD = mac ? '⌘' : 'Ctrl+';
const SHIFT = mac ? '⇧' : 'Shift+';

export const KEYS = {
  undo: `${MOD}Z`,
  redo: `${SHIFT}${MOD}Z`,
  duplicate: `${MOD}D`,
  rename: 'F2',
  forward: `${MOD}]`,
  backward: `${MOD}[`,
  front: `${SHIFT}${MOD}]`,
  back: `${SHIFT}${MOD}[`,
  remove: mac ? '⌫' : 'Del',
  exploded: 'E',
  ambient: 'A',
  resetView: '0',
  left: '[',
  right: ']',
  help: '?',
} as const;

/** What the shortcuts dialog lists, by what someone is trying to do. */
export const SHORTCUTS: { title: string; rows: [keys: string, what: string][] }[] = [
  {
    title: 'On the watch',
    rows: [
      ['Drag a layer', 'Move it'],
      [`${mac ? '⇧' : 'Shift'} drag`, 'Turn it'],
      [`${mac ? '⌥' : 'Alt'} while dragging`, 'Move without snapping'],
      ['Drag outside the face', 'Turn the watch'],
      ['Double-click', 'Face the front again'],
    ],
  },
  {
    title: 'Selected layer',
    rows: [
      ['Arrow keys', 'Nudge by 1'],
      [`${mac ? '⇧' : 'Shift'} arrow keys`, 'Nudge by 10'],
      [KEYS.duplicate, 'Duplicate'],
      [KEYS.rename, 'Rename'],
      [`${KEYS.forward} and ${KEYS.backward}`, 'Bring forward or send backward'],
      [`${KEYS.front} and ${KEYS.back}`, 'Bring to front or send to back'],
      [KEYS.remove, 'Delete'],
      ['Esc', 'Select nothing'],
    ],
  },
  {
    title: 'Everywhere',
    rows: [
      [KEYS.undo, 'Undo'],
      [KEYS.redo, 'Redo'],
      [KEYS.ambient, 'Always-On preview'],
      [KEYS.exploded, 'Pull the layers apart'],
      [KEYS.resetView, 'Face the front again'],
      [`${KEYS.left} and ${KEYS.right}`, 'Hide or show the side panels'],
      [KEYS.help, 'This list'],
    ],
  },
];
