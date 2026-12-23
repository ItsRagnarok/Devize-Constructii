import type { Articol, Lucrare, Santier } from './calcule';

/** Tot ce arată ecranele: șantierul ales și lista tuturor. Fără zi de pornire: nu s-a spus încă ce e gata. */
export type Date_ = Santier & { id: number; nume: string; articole: Articol[]; santiere: { id: number; nume: string }[] };

/** Un șantier nou, citit din documentele inginerului. `stari` e ce era deja gata, după documente. */
export type SantierNou = { nume: string; lucrari: Lucrare[]; articole: Articol[]; stari: Record<string, number> };
