import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import plugin from '../plugin.js';
import { ROUTES_AREA, createContext } from './sdk.js';

const { ctx, contributions } = createContext();
plugin.register(ctx);
const page = contributions.find((contribution) => contribution.area === ROUTES_AREA);
const container = document.getElementById('app');
if (container && page?.render) createRoot(container).render(createElement(page.render));
