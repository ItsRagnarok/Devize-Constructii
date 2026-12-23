import * as Haptics from 'expo-haptics';
import { Alert, Platform, Share } from 'react-native';

/** Întrebare de confirmare, cu fereastra sistemului. */
export function intreaba(titlu: string, mesaj: string, da: string, fa: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${titlu}\n\n${mesaj}`)) fa(); return; }
  Alert.alert(titlu, mesaj, [{ text: 'Renunță', style: 'cancel' }, { text: da, style: 'destructive', onPress: fa }]);
}

export function anunta(titlu: string, mesaj: string) {
  if (Platform.OS === 'web') window.alert(`${titlu}\n\n${mesaj}`);
  else Alert.alert(titlu, mesaj);
}

/** Schimbă datele abia după ce s-a închis fereastra de deasupra, ca iPhone-ul să nu piardă ecranul de sub ea. */
export const dupaInchidere = (f: () => void) => { setTimeout(f, Platform.OS === 'web' ? 50 : 450); };

export const vibreaza = () => { if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };

export async function trimite(text: string) {
  try {
    if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(text); window.alert('Am copiat raportul:\n\n' + text); return; }
    await Share.share({ message: text });
  } catch { /* a închis fereastra de trimitere */ }
}
