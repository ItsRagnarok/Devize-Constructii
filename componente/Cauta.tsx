import { TextInput, View } from 'react-native';
import { useCulori } from './culori';

export { seamana } from '@/lib/nume';

export function Cauta({ text, onText }: { text: string; onText: (t: string) => void }) {
  const c = useCulori();
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
      <TextInput value={text} onChangeText={onText} placeholder="Caută" accessibilityLabel="Caută" placeholderTextColor={c.slab} selectionColor={c.plan} clearButtonMode="while-editing" autoCorrect={false} returnKeyType="search"
        style={{ backgroundColor: c.camp, color: c.text, borderRadius: 10, minHeight: 44, paddingHorizontal: 14, fontSize: 17 }} />
    </View>
  );
}
