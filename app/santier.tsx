import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Buton, Icoana, Rand, T } from '@/componente/baza';
import { useCulori } from '@/componente/culori';
import { useInchide } from '@/componente/Inchide';
import { Pagina } from '@/componente/Pagina';
import { alegeDocument, type Document } from '@/lib/alegeDocument';
import { bani, inLei, numar, parte } from '@/lib/calcule';
import { adaugBani, cateLucrari, facSantier, numeSantier } from '@/lib/citire/santier';
import type { DocBani, DocGrafic } from '@/lib/citire/tipuri';
import { puneSantier, schimbaSantier, useAzi, useDate } from '@/lib/date';
import { anunta, dupaInchidere } from '@/lib/sistem';

/** Un șantier din cele două documente ale inginerului. Cu `id`: documente mai noi pentru cel deschis, notările rămân. */
export default function Santier() {
  const d = useDate(), { n } = useAzi(), c = useCulori(), inchide = useInchide(), { id } = useLocalSearchParams<{ id?: string }>(), vechi = id === String(d.id) && d.id ? d : null;
  const [grafic, setGrafic] = useState<{ fisier: string; doc: DocGrafic } | null>(null), [lista, setLista] = useState<{ fisier: string; doc: DocBani } | null>(null);
  const [nume, setNume] = useState(''), [citesc, setCitesc] = useState<Document['fel'] | null>(null);

  const alege = async (fel: Document['fel']) => {
    try {
      const x = await alegeDocument(fel, () => setCitesc(fel));
      if (x?.fel === 'grafic') { setGrafic(x); if (!nume) setNume(numeSantier(x.doc)); }
      if (x?.fel === 'bani') setLista(x);
    } catch (e) {
      anunta('Nu pot citi fișierul', e instanceof Error ? e.message : 'Încearcă alt fișier.');
    } finally { setCitesc(null); }
  };

  const gata = () => {
    const titlu = nume.trim() || 'Șantierul meu';
    inchide();
    dupaInchidere(() => {
      if (!vechi) { puneSantier(facSantier(titlu, grafic!.doc, lista?.doc ?? null)); return; }
      const nou = grafic ? facSantier(vechi.nume, grafic.doc, lista?.doc ?? null) : adaugBani(vechi.nume, vechi.lucrari, lista!.doc);
      const exista = new Set(nou.lucrari.map((l) => l.id));
      if (!lista) nou.articole = vechi.articole.map((a) => ({ ...a, lucrare: a.lucrare && exista.has(a.lucrare) ? a.lucrare : null }));
      // Ce era notat pe lucrare, fără articole, trece pe articolele care apar acum sub ea.
      const erau = new Set(vechi.articole.map((a) => a.id));
      for (const a of nou.articole) {
        const l = erau.has(a.id) ? undefined : vechi.lucrari.find((x) => x.id === a.lucrare), p = l ? parte(l, n, vechi) : 0;
        if (p > 0) nou.stari[a.id] = Math.max(nou.stari[a.id] ?? 0, p * (a.cantitate ?? 10));
      }
      schimbaSantier(vechi.id, nou);
    });
  };

  const suma = lista ? bani(lista.doc.articole.map((a) => ({ ...a, lucrare: null, um: null, cantitate: null })), 0, { pornire: { zi: '', stari: {} }, notari: [] }).total : 0;
  const nLucrari = grafic ? cateLucrari(grafic.doc) : 0, nArticole = lista?.doc.articole.length ?? 0;
  const rand = (fel: Document['fel'], titlu: string, gol: string, plin: string | null, ultim?: boolean) => (
    <Rand titlu={titlu} sub={citesc === fel ? 'Se citește…' : plin ?? gol} ultim={ultim} onPress={citesc ? undefined : () => alege(fel)} eticheta={`${titlu}, ${plin ?? gol}`}
      stanga={<Icoana nume={plin ? 'checkmark.circle.fill' : fel === 'grafic' ? 'calendar' : 'banknote'} web={plin ? 'check_circle' : fel === 'grafic' ? 'calendar_month' : 'payments'} culoare={plin ? 'bine' : 'plan'} marime={28} />}
      dreapta={<T culoare="plan">{plin ? 'Schimbă' : 'Alege'}</T>} />
  );
  return (
    <Pagina>
      <Stack.Screen options={{ title: vechi ? 'Documente mai noi' : 'Șantier nou' }} />
      <T culoare="slab" style={{ paddingHorizontal: 20, paddingVertical: 12 }}>{vechi ? `${vechi.nume}. Ce ai notat rămâne.` : 'Alege cele două documente pe care le ai deja.'}</T>
      {rand('grafic', 'Graficul de execuție', 'Din Microsoft Project', grafic && `${grafic.fisier} · ${nLucrari} lucrări`)}
      {rand('bani', 'Lista cu banii', vechi || grafic ? 'Din Numbers sau Excel' : 'Din Numbers sau Excel. Se poate pune și mai târziu.', lista && `${lista.fisier} · ${numar(nArticole)} articole${suma ? `, ${inLei(suma)}` : ', fără prețuri'}`, true)}
      {lista?.doc.observatii.length ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => anunta('Ce am observat în listă', lista.doc.observatii.join('\n\n'))} style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <T culoare="plan">{lista.doc.observatii.length === 1 ? 'Am o observație la listă' : `Am ${lista.doc.observatii.length} observații la listă`}</T>
        </Pressable>
      ) : null}
      <View style={{ padding: 20, gap: 16 }}>
        {grafic && !vechi ? (
          <View style={{ gap: 6 }}>
            <T fel="mic" culoare="slab">Cum îi spui șantierului</T>
            <TextInput value={nume} onChangeText={setNume} accessibilityLabel="Numele șantierului" selectionColor={c.plan} maxLength={60} selectTextOnFocus
              style={{ backgroundColor: c.camp, color: c.text, borderRadius: 10, minHeight: 50, paddingHorizontal: 14, fontSize: 17 }} />
          </View>
        ) : null}
        <Buton text={vechi ? 'Folosește documentele astea' : 'Adaugă șantierul'} onPress={gata} inactiv={!!citesc || (vechi ? !grafic && !lista : !grafic)} />
      </View>
    </Pagina>
  );
}
