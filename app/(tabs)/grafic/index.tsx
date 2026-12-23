import { useState } from 'react';
import { View } from 'react-native';
import { T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { Linii } from '@/componente/Linii';
import { Pagina } from '@/componente/Pagina';
import { Segmente } from '@/componente/Segmente';
import { dataScurta, luna, numar, nrZi, perioada, stareTotala, textZi, verdict, ziSaptamana } from '@/lib/calcule';
import { useAzi, useDate } from '@/lib/date';

const FELURI = ['Săptămână', 'Lună', 'Tot'];

export default function Grafic() {
  const d = useDate(), { n } = useAzi(), c = useCulori(), [fel, setFel] = useState(0);
  const t = stareTotala(d, n), bine = t.zile <= 0;
  const inceput = Math.min(...d.lucrari.map((l) => nrZi(l.inceput))), sfarsit = Math.max(...d.lucrari.map((l) => nrZi(l.sfarsit)), n);
  const [an, l] = textZi(n).split('-').map(Number);
  const [a, b] = fel === 0 ? [n - ziSaptamana(n), n - ziSaptamana(n) + 6]
    : fel === 1 ? [n - Number(textZi(n).slice(8)) + 1, Math.round(Date.UTC(an, l, 0) / 864e5)] : [inceput, sfarsit];
  // Înainte de prima zi notată nu știm ce s-a făcut, deci comparăm doar de atunci încoace.
  const p0 = nrZi(d.pornire.zi), de = Math.max(a, p0), p = perioada(d, de, n);
  const puncte = (x: number) => `${x >= 0 ? '+' : ''}${numar(x * 100, 1)}%`;
  return (
    <Pagina titlu="Grafic">
      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        <T fel="titlu" culoare={bine ? 'bine' : 'tarziu'}>{verdict(t.zile)}</T>
        <Segmente valori={FELURI} ales={fel} onAles={setFel} />
        <Linii a={a} b={b} n={n} s={d} fel={fel} />
      </View>
      {fel < 2 ? (
        <View style={{ flexDirection: 'row', paddingHorizontal: 20, paddingTop: 20, gap: 20 }}>
          <Cifra text="Graficul cerea" valoare={puncte(p.plan)} culoare="plan" />
          <View style={{ width: 1, backgroundColor: c.linie }} />
          <Cifra text={fel === 0 ? 'Ai făcut săptămâna asta' : `Ai făcut în ${luna(n)}`} valoare={puncte(p.real)} culoare={p.real >= p.plan - 0.0005 ? 'bine' : 'tarziu'} />
        </View>
      ) : null}
      {fel < 2 && p0 > a ? <T fel="mic" culoare="slab" style={{ paddingHorizontal: 20, paddingTop: 14 }}>Socotit din {dataScurta(p0)}, de când notezi.</T> : null}
    </Pagina>
  );
}

const Cifra = ({ text, valoare, culoare }: { text: string; valoare: string; culoare: 'plan' | 'bine' | 'tarziu' }) => (
  <View style={{ flex: 1, gap: 2 }}><T fel="mic" culoare="slab">{text}</T><T fel="titlu" culoare={culoare}>{valoare}</T></View>
);
