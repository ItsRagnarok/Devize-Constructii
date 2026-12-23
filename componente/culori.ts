import { useColorScheme } from 'react-native';

// Fiecare culoare are un singur rol: galben = apasă, albastru = graficul, verde = la timp, portocaliu = întârziere.
const LUMINA = { fundal: '#FFFFFF', camp: '#F2F2F7', text: '#000000', slab: '#66666B', linie: '#D8D8DC', pista: '#E5E5EA', galben: '#FFCC00', peGalben: '#000000', plan: '#0A66E0', bine: '#1E7D34', tarziu: '#C94A00', rosu: '#D70015' };
const NOAPTE: typeof LUMINA = { fundal: '#000000', camp: '#1C1C1E', text: '#FFFFFF', slab: '#A1A1A8', linie: '#38383A', pista: '#2C2C2E', galben: '#FFCC00', peGalben: '#000000', plan: '#4DA3FF', bine: '#30D158', tarziu: '#FF8A3D', rosu: '#FF453A' };

export type Culori = typeof LUMINA;
export const useCulori = (): Culori => (useColorScheme() === 'dark' ? NOAPTE : LUMINA);
