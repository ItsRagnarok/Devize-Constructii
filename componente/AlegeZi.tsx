import DateTimePicker from '@react-native-community/datetimepicker';
import { nrZi, ziLocala } from '@/lib/calcule';

const caData = (zi: string) => { const [a, l, z] = zi.split('-').map(Number); return new Date(a, l - 1, z, 12); };

/** Selectorul de dată al iPhone-ului, în forma lui mică. */
export function AlegeZi({ zi, min, max, onZi }: { zi: string; min: string; max: string; onZi: (zi: string) => void }) {
  return (
    <DateTimePicker value={caData(zi)} mode="date" display="compact" locale="ro-RO" minimumDate={caData(min)} maximumDate={caData(max)}
      onValueChange={(_: unknown, d: Date) => { const z = ziLocala(d); if (nrZi(z) >= nrZi(min) && nrZi(z) <= nrZi(max)) onZi(z); }} />
  );
}
