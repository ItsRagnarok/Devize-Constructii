# Specificație PolyX, versiunea 1

Replanificată după răspunsurile inginerului. Dorința lui unică: progresul zilnic, săptămânal și lunar față de graficul de execuție. Varianta veche, cu bani și faze, e mai jos, doar ca istoric.

## De unde vin datele

1. **Graficul**: ce lucrări sunt, unde, când încep, când trebuie gata și, unde se știe, cantitatea. Se aduce o dată, dintr-un fișier PolyX ales din telefon. Fișierul îl pregătim noi din Microsoft Project și nu intră în codul public.
2. **Ce era gata la început**: se bifează o dată.
3. **Notările**: ce s-a făcut în fiecare zi. Doar asta se completează zilnic.

Aplicația le compară. Nu ia nimic de pe internet.

## Ecranele

- **Începutul**: „Alege graficul” sau „Încearcă un exemplu”.
- **Ce e gata acum?**: lucrările care trebuiau terminate și cele în lucru. Bifă sau „Cât?”.
- **Azi**: zilele de întârziere, două bare (graficul cere, ai făcut), „Notează ce ai făcut”, lucrările în lucru cu ținta pe zi. Apăsare pe o lucrare: direct la „cât”.
- **Notarea**: unde, ce, cât. Se poate alege o zi trecută.
- **Lucrări**: toate lucrările pe locuri, cu dunga lor de timp și starea în cuvinte. Apăsare: detaliul și notările ei.
- **Grafic**: linia graficului și linia reală, pe săptămână, lună sau tot.
- **Jurnal**: notările pe zile, modificare, ștergere prin glisare, raportul zilei de trimis.

## Formulele

- Greutatea unei lucrări = zilele ei lucrătoare (luni-vineri, fără sărbători legale).
- Graficul cere = zile lucrătoare trecute / zile lucrătoare ale lucrării, de la 0 la 100%.
- Făcut = (gata la început + notări) / cantitate, cel mult 100%. Fără cantitate: nivel de la 0 la 10, contează ultima notare.
- Total = media lucrărilor, după greutate.
- Întârziere = zilele lucrătoare dintre ziua în care graficul cerea procentul de acum și azi. Sub două zile e „La timp”.
- Ținta pe zi = ce a rămas dimineața / zilele lucrătoare până la termen. Sub cinci zile rămase se arată doar ce a rămas.

## Nu intră în versiunea 1

Bani, poze, raport PDF, vreme, oameni, conturi, mai multe lucrări, schimbarea termenelor din telefon, citirea directă a fișierelor .mpp.

---

# Istoric: prima variantă

## Problema

Inginerul ține azi două documente separate: unul cu plățile și unul cu graficul de execuție. Le completează manual. Vrea să noteze o singură dată, pe telefon, ce s-a făcut în ziua respectivă, iar restul să se calculeze.

## Ecranele

Imaginile sunt în `docs/ecrane/`. Mock-up-ul din `docs/mockup/Main.dc.html` arată textele, culorile și logica. E doar referință vizuală, nu copia codul în aplicație.

### 1. Azi (`1-azi.png`)
- Data de azi și numele lucrării.
- Desenul halei, umplut cu portocaliu de la stânga la dreapta cât e procentul total.
- Procentul total, mare.
- Butonul „Notează ce s-a făcut”.
- Lista notărilor de azi. Apăsare: modifică. Glisare: șterge. Fără notări: „Încă nimic notat azi.”

### 2. Unde ai lucrat? (`2-unde.png`)
- Se deschide ca fereastră nativă de jos.
- Fazele lucrării, cu pictogramă și procent sau „Gata”.

### 3. Ce ai făcut? (`3-ce.png`)
- Articolele fazei, cu inel de progres și „Mai sunt 252 m²”.
- Ordinea: întâi cele notate recent, apoi cele începute, apoi restul, la final cele terminate.
- Peste 10 articole apare căutarea nativă, care ignoră diacriticele.

### 4. Cât ai făcut azi? (`4-cat.png`)
- Cifră mare, unitatea lângă ea, tastatura numerică a sistemului deschisă.
- „Era 40%” și „Acum 47%”, actualizate la fiecare cifră.
- Bifa salvează, dă o vibrație scurtă și întoarce la Azi. Fără cantitate, bifa e inactivă.
- Peste cantitatea rămasă: se poate salva, dar scrie clar „Cu 12 m² peste cantitatea din contract”.

### 5. Grafic (`5-grafic.png`)
- Sus toată lucrarea, sub ea fiecare fază, pe aceeași axă de timp.
- Dunga începe și se termină la datele planificate. Partea colorată e procentul executat.
- Linia albastră e ziua de azi.
- Starea în cuvinte: „Gata”, „La timp”, „4 zile în urmă”, „Urmează”.
- Apăsare pe o fază: schimbă data de început și de final, cu selectorul nativ.

### 6. Bani (`6-bani.png`)
- Suma lunii curente, apoi pe faze, apoi executat până azi și valoarea contractului.
- Se poate alege altă lună.

## Datele

- **Lucrare**: nume.
- **Fază**: nume, pictogramă, culoare, început, final, ordine.
- **Articol**: fază, nume, unitate, cantitate totală, preț unitar, cantitate executată înainte de prima folosire.
- **Notare**: articol, zi, cantitate, observație opțională, momentul salvării.

## Formulele

- Executat articol = executat inițial + suma notărilor.
- Procent articol = executat / cantitate totală, cel mult 100%.
- Procent fază = suma (valoare articol × procent) / suma valorilor articolelor. Valoare = cantitate × preț.
- Procent total = aceeași formulă, peste toate articolele.
- Bani pe lună = suma (cantitate notată × preț) în luna respectivă, inclusiv peste contract.
- Executat până azi, în lei = suma (valoare articol × procent), deci plafonat la contract.
- Procent planificat = zile trecute din fază / durata fazei, între 0 și 100%.
- Zile în urmă = (planificat − executat) × durata fazei, rotunjit. Sub o zi înseamnă „La timp”.

Exemplu de test: articol de 420 m² cu 168 m² executați are 40%. După o notare de 30 m² are 47% la rotunjire.

Datele de exemplu conțin și `executatLunaCurentaInitial`, doar ca pagina Bani să nu fie goală. Se adună la luna din `lunaExemplu`.

## Aspect

- Fundal și carduri: culorile de sistem iOS pentru liste grupate.
- Accent: portocaliu `#FF6A2B`, cu text negru pe el. Roșul de sistem doar pentru întârziere și ștergere.
- Fontul sistemului. Fără fonturi, umbre sau gradiente proprii.

## Etapele

1. **Se deschide pe telefon.** Proiect Expo, meniul nativ, cele trei pagini cu datele de exemplu, doar citire.
2. **Notarea.** Cei trei pași, salvare în telefon, modificare, ștergere, procente vii.
3. **Grafic și Bani.** Date planificate editabile, luni, stări.
4. **Finisaj.** Mod întunecat, text mare, telefoane mici, pictogramă și ecran de pornire.
5. **Datele reale.** Abia după ce inginerul a folosit versiunea cu exemple. Vezi mai jos.

După fiecare etapă te oprești și Emanuel încearcă pe telefon.

## Datele reale, etapa 5

`date-reale/articole.json` are 1.743 de articole din contractul de bază, extrase din centralizatorul inginerului. Fiecare rând e o listă:

`[id, grup, nume, unitate, cantitate, valoareOferta, valoareContract, executatLei, procentPornire, [[luna, lei], ...]]`

- `luna` 0 este decembrie 2025 și 10 este octombrie 2026. Anii sunt presupuși, trebuie confirmați.
- Partea din `id` dinainte de cratimă e lista de lucrări din `date-reale/liste.json`: `[id, titlu, [firme]]`.
- Preț unitar: valoareContract / cantitate. Fără contract, valoareOferta / cantitate, marcat ca estimat.
- Sunt 46 de liste, prea multe pentru pasul „Unde”. Întâi se alege obiectivul (prima cifră din id: 1 hală, 2 depozit, 3 platforme și rețele, 4 cabină poartă, 5 demolări, 6 organizare), apoi lista. Obiectivul ales rămâne ținut minte, ca să fie tot trei pași zi de zi.
- 35 de articole au execuție fără valoare de contract. Actul adițional și gazul exterior lipsesc. Se clarifică cu inginerul.
- Termenele planificate lipsesc. Se iau din documentul lui cu timpii de execuție.

## Nu intră în versiunea 1

Conturi, sincronizare, mai mulți utilizatori, poze, facturi, import din Numbers sau Excel, versiune Android publicată.
