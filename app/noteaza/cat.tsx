import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useContext, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { AlegeZi } from '@/componente/AlegeZi';
import { Bara, Buton, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { useInchide } from '@/componente/Inchide';
import { Pagina } from '@/componente/Pagina';
import { ZiNotare } from '@/componente/ZiNotare';
import { articolePe, citesteNumar, cuCantitate, cuUm, facut, gaseste, inLei, numar, nrZi, parte, peZi, total } from '@/lib/calcule';
import { laNivel } from '@/lib/contopeste';
import { adauga, modifica, puneStari, sterge, useAzi, useDate } from '@/lib/date';
import { vibreaza } from '@/lib/sistem';

/**
 * Pasul 3: cât. Același ecran și pentru modificarea unei notări (notare) și pentru ce era gata la început (pornire).
 * Cu `inapoi`, după salvare rămâi la lista de articole, ca să-l notezi pe următorul.
 */
export default function Cat() {
  const d = useDate(), azi = useAzi(), c = useCulori(), inchide = useInchide();
  const p = useLocalSearchParams<{ id: string; notare?: string; pornire?: string; inapoi?: string }>();
  const l = gaseste(d, p.id), articol = d.articole.find((x) => x.id === p.id), veche = d.notari.find((x) => String(x.id) === p.notare), pornire = p.pornire === '1';
  // La început, o lucrare cu multe articole se poate spune dintr-o apăsare: cam cât la sută e gata.
  const toate = pornire && l && !articol ? articolePe(d, l.id) : [];
  const initial = toate.length ? undefined : pornire ? (l ? d.pornire.stari[l.id] : undefined) : veche?.valoare;
  const [text, setText] = useState(initial === undefined ? '' : numar(initial).replace(/\./g, ''));
  const [lung, setLung] = useState(false);
  const [ziAleasa, tineZi] = useContext(ZiNotare), [zi, setZi] = useState(veche?.zi ?? (ziAleasa || azi.zi));
  if (!l) return null;

  const tot = total(l), cantitate = cuCantitate(l), v = citesteNumar(text);
  const altele = toate.length ? Math.round(parte(l, azi.n, d) * 10) : pornire ? 0 : facut(l, cantitate ? Math.max(azi.n, nrZi(zi)) : nrZi(zi), d, veche?.id);
  const dupa = v === null ? altele : cantitate ? altele + v : v;
  const ramas = Math.max(0, Math.round((tot - altele) * 100) / 100), peste = Math.round((dupa - tot) * 100) / 100;
  const dejaZi = !veche && !pornire && cantitate ? peZi(d, zi).find((x) => x.lucrare.id === l.id)?.valoare : undefined;
  const sePoate = v !== null && (pornire || (cantitate ? v > 0 : v !== altele || !!veche));

  // Tastatura iPhone-ului are o singură tastă pentru zecimale, virgulă sau punct, după regiune. Niciodată nu înseamnă mii.
  const scrie = (t: string) => setText(Platform.OS === 'web' ? t : t.replace(/\./g, ','));
  const spune = !articol ? '' : !articol.valoare && !articol.lucrare ? 'Fără preț și fără termen. Rămâne în Jurnal și în raport.'
    : !articol.valoare ? 'Fără preț în listă, nu intră la bani.' : !articol.lucrare ? 'Fără termen în grafic, nu schimbă întârzierea.' : '';

  const salveaza = () => {
    if (v === null) return;
    if (toate.length) puneStari(laNivel(toate, v));
    else if (pornire) puneStari({ [l.id]: v || null });
    else if (veche && cantitate) modifica({ ...veche, zi, valoare: v });
    else {
      // La niveluri rămâne o singură notare pe zi, ca în Jurnal să nu fie una care nu mai contează.
      if (veche) sterge(veche.id);
      if (!cantitate) d.notari.filter((x) => x.lucrare === l.id && x.zi === zi && x.id !== veche?.id).forEach((x) => sterge(x.id));
      adauga({ lucrare: l.id, zi, valoare: v });
    }
    vibreaza();
    if (!pornire && !veche) tineZi(zi);
    if (p.inapoi && router.canGoBack()) router.back(); else inchide();
  };

  return (
    <Pagina scriu>
      <Stack.Screen options={{ title: pornire ? 'Cât era gata?' : cantitate ? 'Cât ai făcut?' : 'Cât e gata?' }} />
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 14 }}>
        <View style={{ gap: 6 }}>
          <T fel={l.nume.length > 60 ? 'tare' : 'titlu'} numberOfLines={lung ? undefined : 4}>{lung ? l.intreg ?? l.nume : l.nume}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 170 }}>
              <T culoare="slab">{l.loc}</T>
              {l.intreg || l.nume.length > 90 ? <T fel="mic" culoare="plan" accessibilityRole="button" suppressHighlighting onPress={() => setLung(!lung)}>{lung ? 'Mai scurt' : 'Vezi tot textul'}</T> : null}
            </View>
            {pornire ? null : <AlegeZi zi={zi} min={d.pornire.zi || azi.zi} max={azi.zi} onZi={setZi} />}
          </View>
        </View>

        {cantitate ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <TextInput autoFocus value={text} onChangeText={scrie} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" placeholderTextColor={c.slab} maxLength={9} selectTextOnFocus maxFontSizeMultiplier={1.2}
              accessibilityLabel={l.um ? `Cantitatea, în ${l.um}` : 'Cantitatea'} selectionColor={c.plan}
              style={{ flex: 1, minWidth: 0, fontSize: text.length > 6 ? 44 : 60, fontWeight: '700', color: c.text, paddingVertical: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }} />
            {l.um ? <T fel="titlu" culoare="slab">{l.um}</T> : null}
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {[[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]].map((r) => (
              <View key={r[0]} style={{ flexDirection: 'row', gap: 8 }}>
                {r.map((k) => {
                  const plin = k <= (v ?? altele), nou = v !== null && plin;
                  return (
                    <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${k} din 10`} accessibilityState={{ selected: k === v }} onPress={() => setText(String(k))}
                      style={{ flex: 1, height: 56, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: nou ? c.galben : plin ? c.linie : c.camp }}>
                      <T fel="tare" culoare={nou ? 'peGalben' : 'text'}>{k}</T>
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <T fel="mic" culoare="slab">10 înseamnă terminat.</T>
            {pornire && (initial || (toate.length && parte(l, azi.n, d) > 0)) ? <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setText('0')}><T culoare="plan">Neînceput</T></Pressable> : null}
          </View>
        )}

        {dejaZi ? <T culoare="slab">{`Notat deja: ${cuUm(dejaZi, l)}. Acum se adaugă.`}</T> : null}

        <View style={{ gap: 6 }}>
          <Bara parte={dupa / tot} culoare={dupa >= tot ? 'bine' : 'plan'} />
          <T culoare={peste > 0 ? 'tarziu' : 'slab'}>
            {peste > 0 && cantitate ? `${cuUm(peste, l)} peste cantitatea din ${articol ? 'lista cu banii' : 'grafic'}`
              : cantitate ? `${numar(dupa)} din ${cuUm(tot, l)}` : `${numar(dupa)} din 10 gata`}
          </T>
          {articol?.valoare && v && !pornire ? <T culoare="slab">{cantitate ? inLei((articol.valoare / tot) * v) : inLei((articol.valoare / tot) * (v - altele))}</T> : null}
          {spune && !pornire ? <T culoare="slab">{spune}</T> : null}
          {cantitate && ramas > 0 && v !== ramas ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setText(numar(ramas).replace(/\./g, ''))} style={{ paddingVertical: 4 }}>
              <T culoare="plan">{pornire ? 'E gata toată' : `Am terminat tot: ${cuUm(ramas, l)}`}</T>
            </Pressable>
          ) : null}
        </View>

        {toate.length ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.replace({ pathname: '/noteaza/ce', params: { lucrare: l.id, pornire: '1' } })} style={{ paddingVertical: 4 }}>
            <T culoare="plan">{`Scriu pe fiecare articol (${toate.length})`}</T>
          </Pressable>
        ) : null}
        <Buton text="Salvează" onPress={salveaza} inactiv={!sePoate} />
        {veche ? (
          <Pressable accessibilityRole="button" onPress={() => { sterge(veche.id); inchide(); }} style={{ alignItems: 'center', padding: 12 }}>
            <T culoare="rosu">Șterge notarea</T>
          </Pressable>
        ) : null}
      </View>
    </Pagina>
  );
}
