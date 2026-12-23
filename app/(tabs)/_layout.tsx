import { NativeTabs } from 'expo-router/native-tabs';
import { useCulori } from '@/componente/culori';

export default function File() {
  const c = useCulori();
  return (
    <NativeTabs tintColor={c.plan}>
      <NativeTabs.Trigger name="(azi)">
        <NativeTabs.Trigger.Label>Azi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'sun.max', selected: 'sun.max.fill' }} md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="lucrari">
        <NativeTabs.Trigger.Label>Lucrări</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar.doc.horizontal" md="view_timeline" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="grafic">
        <NativeTabs.Trigger.Label>Grafic</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.xyaxis.line" md="show_chart" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="bani">
        <NativeTabs.Trigger.Label>Bani</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'banknote', selected: 'banknote.fill' }} md="payments" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="jurnal">
        <NativeTabs.Trigger.Label>Jurnal</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
