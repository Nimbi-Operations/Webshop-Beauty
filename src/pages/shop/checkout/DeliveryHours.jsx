// Openingstijden van een afhaallocatie of afhaalpunt: { "1": [["09:00", "17:30"]] } (1 = maandag).
import React from 'react';
import { SUB } from './ui';
import { kies } from '../front/vorm'; // vorige of nieuwe vorm van de winkel

const DAY = ['', 'ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];

export function Hours({ hours }) {
  const rows = Object.entries(hours || {}).filter(([, v]) => v?.length);
  if (!rows.length) return null;
  return <div style={{ fontSize: 12, color: SUB, marginTop: 4 }}>{rows.map(([d, v]) => `${DAY[d]} ${v.map(([a, b]) => `${a}–${b}`).join(', ')}`).join(kies(' · ', '; '))}</div>;
}
