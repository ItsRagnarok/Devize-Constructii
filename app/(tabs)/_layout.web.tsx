import { Tabs } from 'expo-router/js-tabs';
import { Icoana } from '@/componente/baza';
import { useCulori } from '@/componente/culori';

/** Doar pentru proba din browser. Pe iPhone, meniul e cel nativ, din _layout.tsx. */
export default function File() {
  const c = useCulori();
  const FILE = [['(azi)', 'Azi', 'today'], ['lucrari', 'Lucrări', 'view_timeline'], ['grafic', 'Grafic', 'show_chart'], ['bani', 'Bani', 'payments'], ['jurnal', 'Jurnal', 'menu_book']] as const;
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.plan, tabBarInactiveTintColor: c.slab, tabBarLabelStyle: { fontSize: 12, lineHeight: 16 }, tabBarStyle: { height: 'calc(68px + env(safe-area-inset-bottom))' as unknown as number, paddingTop: 6, paddingBottom: 'calc(10px + env(safe-area-inset-bottom))' as unknown as number } }}>
      {FILE.map(([nume, titlu, web]) => (
        <Tabs.Screen key={nume} name={nume} options={{ title: titlu, tabBarIcon: ({ focused }) => <Icoana nume="circle" web={web} culoare={focused ? 'plan' : 'slab'} marime={24} /> }} />
      ))}
    </Tabs>
  );
}
