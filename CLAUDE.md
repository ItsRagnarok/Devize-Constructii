# Jurnal de șantier

Aplicație iPhone pentru un inginer constructor. În fiecare zi notează ce s-a executat, iar aplicația calculează procentul, graficul și banii.

Citește `docs/SPECIFICATIE.md` și uită-te la imaginile din `docs/ecrane/` înainte să scrii cod.

## Cu cine lucrezi

- Emanuel conduce proiectul și nu scrie cod. Vorbește cu el în română, scurt, fără termeni tehnici neexplicați.
- Tu rulezi comenzile. Când trebuie să facă el ceva, îi spui exact unde apasă.
- Ia singur deciziile tehnice. Întreabă doar ce schimbă produsul, costă bani sau nu se poate întoarce.
- La finalul fiecărei etape: ce poate încerca pe telefon, în cel mult trei rânduri, apoi te oprești și aștepți părerea lui.

## Regula produsului

Trebuie să fie folosită pe șantier, cu o mână, în 15 secunde. Dacă un ecran cere explicații, e greșit.

- Un singur lucru de făcut pe ecran.
- Notarea are exact trei pași: unde, ce, cât.
- Fără termeni de deviz pe ecran (F3, centralizator, eligibil).
- Nu adăuga funcții care nu sunt în specificație. Propune-le la final.

## Tehnologie

- Expo cu React Native, TypeScript și Expo Router, ultima versiune stabilă de SDK. Citește documentația versiunii instalate înainte de a folosi un API: https://docs.expo.dev/llms.txt
- Componente native reale, nu imitații: `NativeTabs` pentru meniu (în SDK 58 și mai nou din `expo-router/native-tabs`), ecran `formSheet` sau `modal` pentru notare, titluri mari native, SF Symbols, tastatura numerică a sistemului, gest nativ de ștergere prin glisare.
- `expo-sqlite` pentru date. Totul merge fără internet. Fără cont și fără server în prima versiune.
- Se testează în Expo Go pe iPhone-ul real, prin cod QR. Nu presupune că există un Mac. Dacă o bibliotecă nu merge în Expo Go, alege alta.
- Mărimea textului urmează setarea din iPhone. Modul întunecat merge de la început.

## Calcule

- Formulele sunt în specificație. Le pui într-un singur loc, `lib/calcule.ts`, ca funcții pure, cu teste.
- Procentele și banii nu se salvează niciodată. Se calculează din notări.
- Cantitățile acceptă virgulă la introducere. Afișare românească: 1.200,5.
- O notare aparține zilei locale, salvată ca `AAAA-LL-ZZ`. Nu folosi UTC pentru zi.

## Date

- `date-exemplu/lucrare.json`: date inventate, cu ele construiești și testezi.
- `date-reale/`: prețuri și firme reale ale unui client. E în `.gitignore`. Nu le urca pe GitHub, nu le trimite nicăieri și nu le include în aplicație până nu cere Emanuel.

## Înainte să spui că e gata

Rulează verificarea de tipuri, testele și `npx expo-doctor`. Spune sincer ce nu ai putut verifica, mai ales ce se vede doar pe telefon.
