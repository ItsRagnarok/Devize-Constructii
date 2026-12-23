import { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { cerut, dataScurta, lunaScurt, nrZi, procent, realizat, type Santier, stareTotala, textZi, ziSaptamana } from '@/lib/calcule';
import { T } from './baza';
import { useCulori } from './culori';

const H = 250, SUS = 20, JOS = 30;

/** Două linii: ce cere graficul (albastru, întrerupt) și ce s-a făcut (plin, până azi). */
export function Linii({ a, b, n, s, fel }: { a: number; b: number; n: number; s: Santier; fel: number }) {
  const c = useCulori(), [w, setW] = useState(0);
  const { plan, real, lo, hi } = useMemo(() => {
    const plan: [number, number][] = [], real: [number, number][] = [], de = Math.max(a - 1, nrZi(s.pornire.zi) - 1);
    const pas = Math.max(1, Math.floor((b - a) / 90));
    for (let z = a - 1; z < b; z += pas) plan.push([z, cerut(s.lucrari, z)]);
    plan.push([b, cerut(s.lucrari, b)]);
    for (let z = de; z < n; z += pas) real.push([z, realizat(s, z)]);
    real.push([n, realizat(s, n)]);
    const v = [...plan, ...real].map((x) => x[1]), min = Math.min(...v), max = Math.max(...v), m = Math.max((max - min) * 0.12, 0.004);
    return { plan, real, lo: fel === 2 ? 0 : min - m, hi: fel === 2 ? 1 : max + m };
  }, [a, b, n, s, fel]);

  const x = (z: number) => ((z - a + 1) / (b - a + 1)) * (w - 9) + 1, y = (v: number) => SUS + (1 - (v - lo) / (hi - lo)) * (H - SUS - JOS);
  const drum = (P: [number, number][]) => P.map(([z, v], i) => `${i ? 'L' : 'M'}${x(z).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const acum = real[real.length - 1][1], planAcum = cerut(s.lucrari, n), culoare = stareTotala(s, n).zile > 0 ? c.tarziu : c.bine;
  const font = Platform.OS === 'web' ? 'system-ui, sans-serif' : undefined;

  const axa: [number, string][] = [];
  if (w) {
    if (fel === 0) for (let z = a; z <= b; z++) axa.push([z - 0.5, 'LMMJVSD'[ziSaptamana(z)]]);
    else if (fel === 1) for (let z = a; z <= b; z += 7) axa.push([z, dataScurta(z)]);
    else {
      const L: number[] = [];
      for (let z = a; z <= b; z++) if (textZi(z).endsWith('-01')) L.push(z);
      L.filter((_, i) => i % Math.ceil(L.length / 6) === 0).forEach((z) => axa.push([z, lunaScurt(z)]));
    }
  }

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityLabel={`Graficul cere ${procent(planAcum)}, ai făcut ${procent(acum)}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 4 }}>
        <Legenda culoare={c.plan} intrerupt text={`Graficul cere ${procent(planAcum)}`} />
        <Legenda culoare={culoare} text={`Ai făcut ${procent(acum)}`} />
      </View>
      {w ? (
        <Svg width={w} height={H}>
          <Line x1={x(n)} x2={x(n)} y1={SUS - 8} y2={H - JOS} stroke={c.linie} strokeWidth={1} />
          <Line x1={0} x2={w} y1={H - JOS} y2={H - JOS} stroke={c.linie} strokeWidth={1} />
          <Path d={drum(plan)} stroke={c.plan} strokeWidth={2.5} strokeDasharray="6 5" fill="none" />
          <Path d={drum(real)} stroke={culoare} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          <Circle cx={x(n)} cy={y(acum)} r={6} fill={culoare} stroke={c.fundal} strokeWidth={2} />
          {axa.map(([z, t], i) => {
            const px = x(z), azi = fel === 0 && z === n - 0.5;
            return px > w - 22 && fel ? null : <SvgText key={i} x={Math.max(px, fel ? 22 : 6)} y={H - 8} fill={azi ? c.plan : c.slab} fontWeight={azi ? '700' : '400'} fontSize={13} fontFamily={font} textAnchor="middle">{t}</SvgText>;
          })}
        </Svg>
      ) : null}
    </View>
  );
}

const Legenda = ({ culoare, text, intrerupt }: { culoare: string; text: string; intrerupt?: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Svg width={20} height={4}><Line x1={0} x2={20} y1={2} y2={2} stroke={culoare} strokeWidth={intrerupt ? 2.5 : 3.5} strokeDasharray={intrerupt ? '6 4' : undefined} /></Svg>
    <T fel="mic" style={{ fontWeight: '600' }}>{text}</T>
  </View>
);
