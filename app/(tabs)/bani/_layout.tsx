import { Stack } from 'expo-router';
import { StivaFila } from '@/componente/Pagina';
export const unstable_settings = { anchor: 'index' };
export default () => (
  <StivaFila titlu="Bani">
    <Stack.Screen name="lista" options={{ title: '', headerLargeTitleEnabled: false }} />
    <Stack.Screen name="[id]" options={{ title: '', headerLargeTitleEnabled: false }} />
  </StivaFila>
);
