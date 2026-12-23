import type { Articol, Lucrare, Santier } from './calcule';
import type { DocBani, RandGrafic } from './citire/tipuri';

/** Titlurile din documente, păstrate ca legătura dintre ele să iasă la fel și când se schimbă doar unul. */
export type Acte = { randuri: RandGrafic[]; liste: DocBani['liste'] };

/** Tot ce arată ecranele: șantierul ales și lista tuturor. Fără zi de pornire: nu s-a spus încă ce e gata. */
export type Date_ = Santier & { id: number; nume: string; articole: Articol[]; acte: Acte; santiere: { id: number; nume: string }[] };

/** Un șantier nou, citit din documentele inginerului. `stari` e ce era deja gata, după documente. */
export type SantierNou = { nume: string; lucrari: Lucrare[]; articole: Articol[]; acte: Acte; stari: Record<string, number> };
