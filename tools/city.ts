// Lays out Kathmandu from its description and says what came of it: how many blocks and houses, and whatever is against the rules of a layout. Run it after changing maps/kathmandu.city.ts.
//   npx tsx tools/city.ts          what there is, and what is wrong
//   npx tsx tools/city.ts --plan   every shape, for the map viewer
import { kathmanduPlan } from '../maps/kathmandu';
import { KATHMANDU } from '../maps/kathmandu.city';
import { checkPlan } from '../src/map/plancheck';

const { plan, made } = kathmanduPlan();
if (process.argv[2] === '--plan') process.stdout.write(JSON.stringify({ plan, edge: KATHMANDU.edge }));
else {
  const { faults, sums } = checkPlan(plan), e = KATHMANDU.edge;
  console.log(`${made.houses} houses in ${made.round + made.across} blocks, ${made.courts} of them round a court; ${sums.houses} buildings in all, ${sums.places} named places; roads are ${Math.round((sums.road / sums.land) * 100)}% of the land`);
  for (const f of faults) console.log(`  ${f.how.padEnd(5)}  ${f.text} [${Math.round(f.x - e)}, ${Math.round(f.y - e)}]`);
}
