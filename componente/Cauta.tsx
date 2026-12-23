import { TextInput, View } from 'react-native';
import { useCulori } from './culori';

const simplu = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Toate cuvintele căutate sunt în text, fără să conteze diacriticele. */
export const seamana = (text: string, caut: string) => { const t = simplu(text); return simplu(caut).split(/\s+/).every((x) => t.includes(x)); };

export function Cauta({ text, onText }: { text: string; onText: (t: string) => void }) {
  const c = useCulori();
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
      <TextInput value={text} onChangeText={onText} placeholder="Caută" accessibilityLabel="Caută" placeholderTextColor={c.slab} selectionColor={c.plan} clearButtonMode="while-editing" autoCorrect={false} returnKeyType="search"
        style={{ backgroundColor: c.camp, color: c.text, borderRadius: 10, minHeight: 44, paddingHorizontal: 14, fontSize: 17 }} />
    </View>
  );
}
