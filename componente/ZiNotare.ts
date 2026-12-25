import { createContext } from 'react';

/** Ziua aleasă la ultima notare, cât e fereastra deschisă. Cine completează ziua de ieri notează mai multe la rând. */
export const ZiNotare = createContext<[string, (zi: string) => void]>(['', () => {}]);
