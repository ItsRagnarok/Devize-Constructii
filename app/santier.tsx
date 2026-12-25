import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Buton, Icoana, Rand, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { useInchide } from '@/componente/Inchide';
import { Pagina } from '@/componente/Pagina';
import { alegeDocument, type Document } from '@/lib/alegeDocument';
import { bani, cate, inLei, stareTotala, verdict } from '@/lib/calcule';
import { cateLucrari, facSantier, numeSantier } from '@/lib/citire/santier';
import { verifica } from '@/lib/citire/potrivire';
import { contopeste } from '@/lib/contopeste';
import type { DocBani, DocGrafic } from '@/lib/citire/tipuri';
import { puneSantier, schimbaSantier, useAzi, useDate } from '@/lib/date';
import { anunta, dupaInchidere, intreaba } from '@/lib/sistem';

const SPUNE = { da: 'Documentele se potrivesc', nu: 'Par de la șantiere diferite', nesigur: 'Verifică tu dacă sunt de la același șantier' };
const CULOARE = { da: 'bine', nu: 'rosu', nesigur: 'text' } as const;

/** Un șantier din cele două documente ale inginerului. Cu `id`: documente mai noi pentru cel deschis, notările rămân. */
export default function Santier() {
  const d = useDate(), { n } = useAzi(), c = useCulori(), inchide = useInchide(), { id } = useLocalSearchParams<{ id?: string }>(), vechi = id === String(d.id) && d.id ? d : null;
  const [grafic, setGrafic] = useState<{ fisier: string; doc: DocGrafic } | null>(null), [lista, setLista] = useState<{ fisier: string; doc: DocBani } | null>(null);
  const [nume, setNume] = useState(''), [vad, setVad] = useState(false), [citesc, setCitesc] = useState<Document['fel'] | null>(null);

  const alege = async (fel: Document['fel']) => {
    try {
      const x = await alegeDocument(fel, () => setCitesc(fel));
      if (x?.fel === 'grafic') { setGrafic(x); if (!nume) setNume(numeSantier(x.doc)); }
      if (x?.fel === 'bani') setLista(x);
    } catch (e) {
      anunta('Nu pot citi fișierul', e instanceof Error ? e.message : 'Încearcă alt fișier.');
    } finally { setCitesc(null); }
  };

  const potrivire = useMemo(() => verifica(grafic?.doc ?? null, lista?.doc ?? null, vechi), [grafic, lista, vechi]);
  const incearca = () => {
    if (potrivire?.raspuns === 'nu') intreaba(SPUNE.nu, `${potrivire.motiv} Dacă le pui împreună, întârzierea și banii vor fi greșite.`, 'Pune-le totuși', () => dupaInchidere(gata));
    else gata();
  };
  const gata = () => {
    const titlu = nume.trim() || 'Șantierul meu', exista = (x: string) => d.santiere.some((s) => s.nume === x);
    let unic = titlu;
    for (let i = 2; exista(unic); i++) unic = `${titlu} (${i})`;
    const nou = facSantier(vechi?.nume ?? unic, grafic?.doc ?? null, lista?.doc ?? null, vechi ?? undefined);
    if (!vechi) { inchide(); dupaInchidere(() => puneSantier(nou)); return; }
    const c = contopeste(vechi, { ...nou, areLista: !!lista }, n);
    const pune = () => { inchide(); dupaInchidere(() => schimbaSantier(vechi.id, c.nou)); };
    // Documentele noi le înlocuiesc pe cele vechi. Dacă scad banii făcuți sau dispar lucrări, vede întâi ce se schimbă.
    const dupa = { ...vechi, ...c.nou, pornire: { ...vechi.pornire, stari: c.nou.stari } }, b0 = bani(vechi.articole, n, vechi).facut, b1 = bani(dupa.articole, n, dupa).facut;
    const z0 = verdict(stareTotala(vechi, n).zile), z1 = verdict(stareTotala(dupa, n).zile), au = new Set(dupa.articole.map((a) => a.id)), lipsa = vechi.articole.filter((a) => !au.has(a.id)).length;
    const spune = [
      c.pierdute ? `${cate(c.pierdute, 'O notare e la o lucrare care nu mai e în documentele noi și nu se mai socotește.', 'notări sunt la lucrări care nu mai sunt în documentele noi și nu se mai socotesc.')} Rămân în Jurnal.` : '',
      lipsa ? `${cate(lipsa, 'Un articol nu mai e', 'articole nu mai sunt')} în lista nouă.` : '',
      b1 < b0 - 1 ? `Banii făcuți scad de la ${inLei(b0)} la ${inLei(b1)}.` : '',
    ].filter(Boolean);
    if (spune.length && z0 !== z1 && vechi.pornire.zi) spune.push(`Acum: ${z0.toLowerCase()}. După: ${z1.toLowerCase()}.`);
    if (spune.length) intreaba('Documentele noi schimbă cifrele', `${spune.join('\n\n')}\n\nDacă nu e ce vrei, pui la loc documentele vechi.`, 'Folosește-le', pune);
    else pune();
  };

  const suma = lista ? bani(lista.doc.articole.map((a) => ({ ...a, lucrare: null, um: null, cantitate: null })), 0, { pornire: { zi: '', stari: {} }, notari: [] }).total : 0;
  const nLucrari = grafic ? cateLucrari(grafic.doc) : 0, nArticole = lista?.doc.articole.length ?? 0;
  const rand = (fel: Document['fel'], titlu: string, gol: string, plin: string | null, ultim?: boolean) => (
    <Rand titlu={titlu} sub={citesc === fel ? 'Se citește…' : plin ?? gol} ultim={ultim} onPress={citesc ? undefined : () => alege(fel)} eticheta={`${titlu}, ${plin ?? gol}`}
      stanga={<Icoana nume={plin ? 'checkmark.circle.fill' : fel === 'grafic' ? 'calendar' : 'banknote'} web={plin ? 'check_circle' : fel === 'grafic' ? 'calendar_month' : 'payments'} culoare={plin ? 'bine' : 'plan'} marime={28} />}
      dreapta={<T culoare="plan">{plin ? 'Schimbă' : 'Alege'}</T>} />
  );
  return (
    <Pagina scriu>
      <Stack.Screen options={{ title: vechi ? 'Documente mai noi' : 'Șantier nou' }} />
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 12 }}>{vechi ? `${vechi.nume}. Ce ai notat rămâne.` : 'Alege cele două documente pe care le ai deja.'}</T>
      {rand('grafic', 'Graficul de execuție', 'Din Microsoft Project', grafic && `${grafic.fisier} · ${cate(nLucrari, 'o lucrare', 'lucrări')}`)}
      {rand('bani', 'Lista cu banii', vechi || grafic ? 'Din Numbers sau Excel' : 'Din Numbers sau Excel. Se poate pune și mai târziu.', lista && `${lista.fisier} · ${cate(nArticole, 'un articol', 'articole')}${suma ? `, ${inLei(suma)}` : ', fără prețuri'}`, true)}
      {lista?.doc.observatii.length ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setVad(!vad)} style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <T culoare="plan">{vad ? 'Ascunde observațiile' : `Am ${cate(lista.doc.observatii.length, 'o observație', 'observații')} la listă`}</T>
          {vad ? lista.doc.observatii.map((o) => <T key={o} fel="mic" culoare="slab" style={{ paddingTop: 8 }}>{o}</T>) : null}
        </Pressable>
      ) : null}
      {potrivire && !citesc ? (
        <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 16 }}>
          <Icoana nume={potrivire.raspuns === 'da' ? 'checkmark.circle.fill' : 'exclamationmark.triangle.fill'} web={potrivire.raspuns === 'da' ? 'check_circle' : 'warning'} culoare={CULOARE[potrivire.raspuns]} marime={24} />
          <View style={{ flex: 1, gap: 2 }}>
            <T fel="tare" culoare={CULOARE[potrivire.raspuns]}>{SPUNE[potrivire.raspuns]}</T>
            {potrivire.motiv ? <T fel="mic" culoare="slab">{potrivire.motiv}</T> : null}
          </View>
        </View>
      ) : null}
      <View style={{ padding: 20, gap: 16 }}>
        {grafic && !vechi ? (
          <View style={{ gap: 6 }}>
            <T fel="mic" culoare="slab">Cum îi spui șantierului</T>
            <TextInput value={nume} onChangeText={setNume} accessibilityLabel="Numele șantierului" selectionColor={c.plan} maxLength={60} selectTextOnFocus
              style={{ backgroundColor: c.camp, color: c.text, borderRadius: 10, minHeight: 50, paddingHorizontal: 14, fontSize: 17 }} />
          </View>
        ) : null}
        <Buton text={vechi ? 'Folosește documentele astea' : 'Adaugă șantierul'} onPress={incearca} inactiv={!!citesc || (vechi ? !grafic && !lista : !grafic)} />
      </View>
    </Pagina>
  );
}
