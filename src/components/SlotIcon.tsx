import { Binoculars, Crown, Dumbbell, FileSignature, Footprints, Trophy } from 'lucide-react';
import type { IconId } from '../game/types';

export const ICON_COLORS: Record<IconId, string> = {
  BALL: '#ff8a2a',
  SHOES: '#e9eef7',
  TRAINING: '#7cc4ff',
  TROPHY: '#ffcf5a',
  SCOUT: '#6ee7c8',
  CONTRACT: '#c9b8ff',
  DRAFT: '#ffd76a',
  CROWN: '#ffb347',
};

function Ball({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <circle cx="24" cy="24" r="19" fill="#ff8a2a" />
      <circle cx="24" cy="24" r="19" stroke="#1b0d02" strokeWidth="2.2" />
      <path d="M5 24h38M24 5v38" stroke="#1b0d02" strokeWidth="2.2" />
      <path d="M11 10.5c6 5 6 22 0 27M37 10.5c-6 5-6 22 0 27" stroke="#1b0d02" strokeWidth="2.2" />
      <ellipse cx="17" cy="15" rx="5" ry="3" fill="#fff" opacity="0.25" />
    </svg>
  );
}

function DraftBadge({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <path d="M24 3l5.6 5.2 7.6-.6 1.4 7.5 6.4 4.2-3 7 3 7-6.4 4.2-1.4 7.5-7.6-.6L24 45l-5.6-5.2-7.6.6-1.4-7.5L3 28.7l3-7-3-7 6.4-4.2 1.4-7.5 7.6.6z" fill="#ffd76a" stroke="#8a5a00" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="12" fill="#0b1222" />
      <path d="M24 15l2.6 5.6 6 .6-4.5 4 1.3 6L24 28.2 18.6 31.2l1.3-6-4.5-4 6-.6z" fill="#ffd76a" />
    </svg>
  );
}

export function SlotIcon({ id, size = 48 }: { id: IconId; size?: number }) {
  const color = ICON_COLORS[id];
  const s = Math.round(size * 0.82);
  switch (id) {
    case 'BALL':
      return <Ball size={size} />;
    case 'DRAFT':
      return <DraftBadge size={size} />;
    case 'SHOES':
      return <Footprints size={s} color={color} strokeWidth={2.2} />;
    case 'TRAINING':
      return <Dumbbell size={s} color={color} strokeWidth={2.2} />;
    case 'TROPHY':
      return <Trophy size={s} color={color} strokeWidth={2.2} />;
    case 'SCOUT':
      return <Binoculars size={s} color={color} strokeWidth={2.2} />;
    case 'CONTRACT':
      return <FileSignature size={s} color={color} strokeWidth={2.2} />;
    case 'CROWN':
      return <Crown size={s} color={color} strokeWidth={2.2} fill="rgba(255,179,71,0.25)" />;
  }
}
