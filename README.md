# PolyX

Aplicație iPhone pentru inginerul de șantier. Citește graficul de execuție (Microsoft Project) și lista cu banii (Numbers sau Excel), iar el notează o dată pe zi ce s-a făcut. Arată zilele de întârziere și leii făcuți, la fiecare șantier.

- `docs/SPECIFICATIE.md`: ce face versiunea 1.
- `lib/calcule.ts`: toate formulele, cu teste în `teste/`.
- `app/`: ecranele. `componente/`: piesele lor. `lib/baza.ts`: datele din telefon (SQLite). `lib/baza.web.ts`: proba din browser.
- `docs/ecrane/`, `docs/mockup/`, `date-exemplu/`: prima variantă, dinainte de replanificare.
- `formular/`: formularul trimis inginerului.

```bash
npm ci
```

Pe iPhone: fila Actions, „iPhone”, ultima rulare, `PolyX-ipa-…`. Fișierul nu e semnat, se instalează cu Sideloadly. `.maestro/tur.yaml` parcurge aplicația într-un iPhone simulat și face poze.

Pentru lucru:

```bash
npx expo start
```

Verificare: `npm run tipuri`, `npm run teste`, `npx expo-doctor`.
