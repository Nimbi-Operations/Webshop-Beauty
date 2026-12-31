// Alles van de stijl Beauty dat de winkel gebruikt, in één apart bestand (laden via front/stijlen.js).
import { beautyCss, beautyVorm } from './beautyCss';
import { nieuweVorm } from './vorm';

export { BeautyHeader, BeautyFooter } from './BeautyChrome';
export { BeautyProductGrid } from './BeautyCards';
export { BeautyProductView } from './BeautyProduct';
export { BeautyCategoryNav, BeautyCategoryWait, renderBeautySection } from './BeautySections';
export const css = (scope, layout) => beautyCss(scope, nieuweVorm(layout)) + (nieuweVorm(layout) ? beautyVorm(scope) : '');
export { keuzeNaam } from './beautyKit';
