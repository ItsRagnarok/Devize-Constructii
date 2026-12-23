import type { Santier } from './calcule';

/** Tot ce e salvat. Fără lucrări: nu s-a ales graficul. Fără zi de pornire: nu s-a spus ce e gata. */
export type Date_ = Santier & { nume: string };
