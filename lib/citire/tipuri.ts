// Ce iese din cele două documente ale inginerului. Citirea se face în telefon, fără internet.

/** Un rând din graficul de execuție (Microsoft Project), în ordinea din document. */
export type RandGrafic = {
  /** Identificatorul unic din Project, ca un grafic nou să se potrivească peste cel vechi. */
  id: string;
  nume: string;
  /** 1 = primul nivel de sub titlul proiectului. */
  nivel: number;
  inceput: string; // AAAA-LL-ZZ
  sfarsit: string; // AAAA-LL-ZZ, ultima zi de lucru
  /** Rând-titlu, care doar adună rândurile de sub el. */
  grup: boolean;
  /** Procentul trecut în Project, între 0 și 1. */
  gata: number;
};
export type DocGrafic = { titlu: string; randuri: RandGrafic[] };

/** Un articol din documentul cu banii: ce, cât, câți lei. */
export type ArticolBani = {
  /** Stabil între două versiuni ale aceluiași document: lista + codul sau numărul articolului. */
  id: string;
  /** Numele scurt al foii sau al listei, cum îl știe inginerul: „1_1 Arhitectura”. */
  lista: string;
  /** Obiectul: „1”, „2”… sau gol dacă nu se știe. */
  obiect: string;
  nume: string;
  um: string;
  cantitate: number;
  /** Lei fără TVA pentru toată cantitatea. 0 dacă documentul nu are preț. */
  valoare: number;
  /** Valoarea vine din coloana „Contract” (sigură) sau din ofertă (estimată). */
  dinContract: boolean;
  /** Cât scrie în document că s-a executat deja, în lei. */
  executat: number;
};
export type DocBani = {
  titlu: string;
  articole: ArticolBani[];
  /** Listele găsite, în ordinea din document, cu numele lor întreg. */
  liste: { cod: string; nume: string; obiect: string }[];
  /** Ce nu s-a putut citi sau nu se leagă, pe înțelesul inginerului. */
  observatii: string[];
};
