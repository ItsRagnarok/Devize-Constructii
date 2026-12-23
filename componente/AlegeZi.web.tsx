import { createElement } from 'react';
import { useCulori } from './culori';

export function AlegeZi({ zi, min, max, onZi }: { zi: string; min: string; max: string; onZi: (zi: string) => void }) {
  const c = useCulori();
  return createElement('input', {
    type: 'date', value: zi, min, max, 'aria-label': 'Ziua',
    onChange: (e: { target: { value: string } }) => { const v = e.target.value; if (v && v >= min && v <= max) onZi(v); },
    style: { fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: 17, color: c.text, background: c.camp, border: 0, borderRadius: 8, padding: '8px 10px', colorScheme: c.fundal === '#000000' ? 'dark' : 'light' },
  });
}
