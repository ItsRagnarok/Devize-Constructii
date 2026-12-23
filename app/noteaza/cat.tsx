import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { AlegeZi } from '@/componente/AlegeZi';
import { Bara, Buton, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { useInchide } from '@/componente/Inchide';
import { Pagina } from '@/componente/Pagina';
import { citesteNumar, cuCantitate, facut, gaseste, inLei, numar, nrZi, peZi, total } from '@/lib/calcule';
import { adauga, modifica, puneStari, sterge, useAzi, useDate } from '@/lib/date';
import { vibreaza } from '@/lib/sistem';

/**
 * Pasul 3: cât. Același ecran și pentru modificarea unei notări (notare) și pentru ce era gata la început (pornire).
 */
export default function Cat() {
  const d = useDate(), azi = useAzi(), c = useCulori(), inchide = useInchide();
  const p = useLocalSearchParams<{ id: string; notare?: string; pornire?: string }>();
  const l = gaseste(d, p.id), articol = d.articole.find((x) => x.id === p.id), veche = d.notari.find((x) => String(x.id) === p.notare), pornire = p.pornire === '1';
  const initial = pornire ? (l ? d.pornire.stari[l.id] : undefined) : veche?.valoare;
  const [text, setText] = useState(initial === undefined ? '' : numar(initial).replace(/\./g, ''));
  const [lung, setLung] = useState(false);
  const [zi, setZi] = useState(veche?.zi ?? azi.zi);
  if (!l) return null;

  const tot = total(l), cantitate = cuCantitate(l), v = citesteNumar(text);
  const altele = pornire ? 0 : facut(l, cantitate ? Math.max(azi.n, nrZi(zi)) : nrZi(zi), d, veche?.id);
  const dupa = v === null ? altele : cantitate ? altele + v : v;
  const ramas = Math.max(0, Math.round((tot - altele) * 100) / 100), peste = Math.round((dupa - tot) * 100) / 100;
  const dejaZi = !veche && !pornire && cantitate ? peZi(d, zi).find((x) => x.lucrare.id === l.id)?.valoare : undefined;
  const sePoate = v !== null && (pornire || (cantitate ? v > 0 : v !== altele || !!veche));

  const salveaza = () => {
    if (v === null) return;
    if (pornire) puneStari({ [l.id]: v || null });
    else if (veche && cantitate) modifica({ ...veche, zi, valoare: v });
    else {
      // La niveluri rămâne o singură notare pe zi, ca în Jurnal să nu fie una care nu mai contează.
      if (veche) sterge(veche.id);
      if (!cantitate) d.notari.filter((x) => x.lucrare === l.id && x.zi === zi && x.id !== veche?.id).forEach((x) => sterge(x.id));
      adauga({ lucrare: l.id, zi, valoare: v });
    }
    vibreaza();
    inchide();
  };

  return (
    <Pagina>
      <Stack.Screen options={{ title: pornire ? 'Cât era gata?' : cantitate ? 'Cât ai făcut?' : 'Cât e gata?' }} />
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 18 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 190 }}><T fel="titlu" numberOfLines={lung ? undefined : 2} onPress={() => setLung(!lung)}>{l.nume}</T><T culoare="slab">{l.loc}</T></View>
          {pornire ? null : <AlegeZi zi={zi} min={d.pornire.zi || azi.zi} max={azi.zi} onZi={setZi} />}
        </View>

        {cantitate ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <TextInput autoFocus value={text} onChangeText={setText} keyboardType="decimal-pad" inputMode="decimal" placeholder="0" placeholderTextColor={c.slab} maxLength={9} selectTextOnFocus maxFontSizeMultiplier={1.2}
              accessibilityLabel={`Cantitatea, în ${l.um}`} selectionColor={c.plan}
              style={{ flex: 1, minWidth: 0, fontSize: text.length > 6 ? 44 : 60, fontWeight: '700', color: c.text, paddingVertical: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }} />
            <T fel="titlu" culoare="slab">{l.um}</T>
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
            {pornire && initial ? <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setText('0')}><T culoare="plan">Neînceput</T></Pressable> : null}
          </View>
        )}

        {dejaZi ? <T culoare="slab">{`Ai notat deja ${numar(dejaZi)} ${l.um} în ziua asta. Ce scrii acum se adaugă.`}</T> : null}

        <View style={{ gap: 6 }}>
          <Bara parte={dupa / tot} culoare={dupa >= tot ? 'bine' : 'plan'} />
          <T culoare={peste > 0 ? 'tarziu' : 'slab'}>
            {peste > 0 && cantitate ? `${numar(peste)} ${l.um} peste cantitatea din ${articol ? 'lista cu banii' : 'grafic'}`
              : cantitate ? `${numar(dupa)} din ${numar(tot)} ${l.um}` : `${numar(dupa)} din 10 gata`}
          </T>
          {articol?.valoare && v && !pornire ? <T culoare="slab">{cantitate ? inLei((articol.valoare / tot) * v) : inLei((articol.valoare / tot) * (v - altele))}</T> : null}
          {cantitate && ramas > 0 && v !== ramas ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setText(numar(ramas).replace(/\./g, ''))} style={{ paddingVertical: 4 }}>
              <T culoare="plan">{pornire ? 'E gata toată' : `Am terminat tot: ${numar(ramas)} ${l.um}`}</T>
            </Pressable>
          ) : null}
        </View>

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
