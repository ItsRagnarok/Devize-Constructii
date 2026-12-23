# Propunerea 2: ce se schimbă față de primul mock-up

Prototipul e în `prototip/`. Se deschide `index.html`. Datele sunt inventate. Specificația veche rămâne valabilă până când Emanuel aprobă varianta asta.

## De ce nu ajungea mock-up-ul

- Lucrarea reală are 1.743 de articole în 46 de liste. „Unde, ce, cât” înseamnă căutat prin sute de rânduri pentru fiecare lucru notat, iar inginerul face mai multe pe zi.
- Pagina Azi arăta totalul, dar nu cât s-a făcut azi și nici cât mai e.
- Timpul și banii erau pe pagini separate, fără legătură între ele.
- O zi obișnuită mișcă totalul cu sub 1%. Rotunjit la întreg, pare că nu s-a întâmplat nimic. Totalul are acum o zecimală.

## Ce propune

1. **Notare într-o singură frază.** „30 mp gips-carton, 12 m țeavă și 2 uși” devine trei notări. Se scrie sau se dictează cu microfonul tastaturii. Omul vede ce s-a înțeles înainte să salveze. Când nu e sigură, aplicația arată variantele. „Am terminat canalizarea” pune tot ce a rămas. Merge fără internet.
2. **Azi**: hala se construiește pe planșă, fiecare piesă e o fază. Sub ea: cât e gata, cât s-a făcut azi, cât mai e și cât e sub plan. Mai jos, ritmul zilnic necesar ca să fie prins termenul.
3. **Lucrarea**: curba „făcut” față de „plan” și fiecare fază cu termen, procent și bani pe același rând. Apăsare: articolele și termenele.
4. **Luna** (în loc de Bani): calendar cu suma fiecărei zile. Zilele uitate se completează de aici.

## Reguli de calcul în plus

- Contribuția zilei la total = procentul total minus procentul fără notările zilei respective.
- Trebuia făcut = suma (valoarea fazei × procent planificat) / valoarea totală. Se presupune că o fază avansează egal pe zile.
- Ritm necesar = cantitate rămasă / zile lucrătoare până la termen, de luni până vineri. Sărbătorile nu sunt scăzute.
- O fază fără termene merge normal, doar că nu apare pe axă și nu intră în plan.

## Ce trebuie să aibă documentul cu timpii

Minimum, pentru fiecare listă de lucrări: **data de început și data de final**. Bun de avut: aceleași date pe grupuri de articole și ordinea dintre ele. Orice format e bun: Excel, Numbers, Project, PDF sau o poză clară.

## La datele reale

- Numele din deviz sunt lungi, de aceea fiecare articol primește un nume scurt și cuvinte de șantier după care e găsit („rigips”). Numele întreg rămâne în pagina articolului.
- În multe instalații articolele diferă doar prin diametru. Acolo fraza trebuie să prindă și mărimea („20 m țeavă de 32”). Prototipul nu face asta încă.
- Desenul halei are 7 piese. Lucrarea reală are 6 obiective, deci fiecare obiectiv primește desenul lui.

## Aspect, cerut de Emanuel

Fără forme rotunjite: colțuri drepte (cel mult 3 px), liste pe toată lățimea, linii subțiri în loc de carduri și umbre, pătrate care se umplu în loc de inele, meniu drept jos. Pe iPhone-urile noi meniul standard Apple e o pastilă rotunjită, deci aplicația va avea nevoie de meniu propriu în loc de `NativeTabs`.

## De lucru azi (varianta curentă)

Graficul mare rămâne pe calculator. Telefonul arată doar lucrul de azi, primește cantitățile și spune dacă e în grafic.

- Lista zilei: din fiecare fază începută, cel mult două articole, întâi cele deja începute. Cel mult 6 în total, întâi fazele cele mai întârziate.
- Ținta = ce rămăsese până ieri / zile lucrătoare până la termen. Nu se schimbă în timpul zilei.
- Apăsare pe o lucrare: „Ținta”, „Tot” sau altă cantitate. Câmpul de jos primește fraze.
- La „Lucrare”: hala, graficul și „Copiază procentele pentru birou”.
- La ora 17, dacă nu s-a notat nimic: mesaj în pagină. Notificarea adevărată vine doar cu aplicația nativă.

**Presupuneri de confirmat cu inginerul:** folosește eDevize sau ceva asemănător; are termene pe faze; vrea ținte zilnice; pe șantier se lucrează de luni până vineri.
