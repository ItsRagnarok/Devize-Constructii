import SegmentedControl, { type SegmentedControlProps } from '@react-native-segmented-control/segmented-control';
import type { ComponentType } from 'react';
import { useColorScheme } from 'react-native';

// Tipurile bibliotecii sunt scrise pentru un React mai vechi. Componenta e cea nativă din iOS.
const Nativ = SegmentedControl as unknown as ComponentType<SegmentedControlProps>;

export function Segmente({ valori, ales, onAles }: { valori: string[]; ales: number; onAles: (i: number) => void }) {
  return <Nativ values={valori} selectedIndex={ales} appearance={useColorScheme() === 'dark' ? 'dark' : 'light'} onChange={(e) => onAles(e.nativeEvent.selectedSegmentIndex)} style={{ height: 40 }} />;
}
