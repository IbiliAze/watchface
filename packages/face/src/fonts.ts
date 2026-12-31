import type { FontId } from './types';

export interface FontDef {
  id: FontId;
  label: string;
  /** CSS family name registered via FontFace. */
  family: string;
  file: string;
  /** Its licence, which an export that includes the font must carry too. */
  licence: string;
  fallback: string;
}

export const FONTS: FontDef[] = [
  {
    id: 'inter',
    label: 'Inter',
    family: 'WF Inter',
    file: '/fonts/inter.ttf',
    licence: '/fonts/licences/OFL-Inter.txt',
    fallback: 'system-ui, sans-serif',
  },
  {
    id: 'space_grotesk',
    label: 'Space Grotesk',
    family: 'WF Space Grotesk',
    file: '/fonts/space_grotesk.ttf',
    licence: '/fonts/licences/OFL-SpaceGrotesk.txt',
    fallback: 'sans-serif',
  },
  {
    id: 'jetbrains_mono',
    label: 'JetBrains Mono',
    family: 'WF JetBrains Mono',
    file: '/fonts/jetbrains_mono.ttf',
    licence: '/fonts/licences/OFL-JetBrainsMono.txt',
    fallback: 'monospace',
  },
  {
    id: 'orbitron',
    label: 'Orbitron',
    family: 'WF Orbitron',
    file: '/fonts/orbitron.ttf',
    licence: '/fonts/licences/OFL-Orbitron.txt',
    fallback: 'sans-serif',
  },
  {
    id: 'dm_serif',
    label: 'DM Serif',
    family: 'WF DM Serif',
    file: '/fonts/dm_serif.ttf',
    licence: '/fonts/licences/OFL-DMSerif.txt',
    fallback: 'serif',
  },
];

export const fontById = (id: FontId) => FONTS.find((f) => f.id === id) ?? FONTS[0];

export const cssFont = (id: FontId, size: number, weight = 400) => {
  const f = fontById(id);
  return `${weight} ${size}px "${f.family}", ${f.fallback}`;
};
