# PolyX

Aplicație iPhone pentru inginerul de șantier. Compară ce cere graficul de execuție cu ce s-a făcut și spune câte zile sunt de întârziere.

- `docs/SPECIFICATIE.md`: ce face versiunea 1.
- `lib/calcule.ts`: toate formulele, cu teste în `teste/`.
- `app/`: ecranele. `componente/`: piesele lor. `lib/baza.ts`: datele din telefon (SQLite). `lib/baza.web.ts`: proba din browser.
- `docs/ecrane/`, `docs/mockup/`, `date-exemplu/`: prima variantă, dinainte de replanificare.
- `formular/`: formularul trimis inginerului.

```bash
npm ci
```

Pe iPhone se deschide în Expo Go, cu același cont Expo ca pe calculator:

```bash
npx expo login
```

```bash
npx expo start
```

Verificare: `npm run tipuri`, `npm run teste`, `npx expo-doctor`.
