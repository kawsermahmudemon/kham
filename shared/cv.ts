/** One page in English that an employer abroad can read: for a tailor as much as for an engineer. */
import type { z } from 'zod';
import type { CvBody } from './schemas.js';

export type Cv = z.infer<typeof CvBody>;
export const NO_CV: Cv = { name: '', want: '', phone: '', email: '', address: '', born: '', passport: false, about: '', skills: '', languages: '', licence: '', work: [], school: [], referee: '' };
/** Bangla letters in a CV meant for a foreign employer are almost always a slip. */
export const bangla = (cv: Cv): boolean => /[\u0980-\u09FF]/.test(JSON.stringify(cv));
