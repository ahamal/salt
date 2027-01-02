// Basantapur (src/render/basantapur) as one of the areas, so that the city can take pieces of it as it takes them of the others (../pick.ts). Its own page draws it whole.
import type { Area } from '../engine';
import { drawPalace } from '../../basantapur/palace';
import { drawGround, drawKumari, drawTaleju, drawTemples, drawThings } from '../../basantapur/square';
export default { title: 'Basantapur', data: { size: [0, 0], houses: [], streets: [], water: [], green: [], river: [], trees: [], walls: [] } as unknown as Area['data'], views: {}, draw(s) { const put = (n: string, d: Parameters<typeof s.piece>[1]) => s.piece(n, d); drawGround(put); drawPalace(put, []); drawTemples(put, []); drawKumari(put, []); drawTaleju(put, []); drawThings(put); } } as Area;
