import scenarios from '#generated/scenarios.json' with { type: 'json' };
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ scenarios });
