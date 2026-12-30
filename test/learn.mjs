import { createRequire } from 'node:module';
import fs from 'node:fs';
const { Learner, play } = createRequire(import.meta.url)('../learn.js');
const trained = JSON.parse(fs.readFileSync(new URL('../trained.json', import.meta.url)));
let bad = 0;
const ok = (t, v, x = '') => { if (!v) bad++; console.log(v ? '  ok ' : 'FAIL ', t, x) };
const zero = play('kick', new Float64Array(new Learner('kick').n), { seed: 3 });
ok('knowing nothing, it falls', zero.fell, `after ${zero.t.toFixed(1)} s`);
const a = play('kick', trained.kick.W, { seed: 8 }), b = play('kick', trained.kick.W, { seed: 8 });
ok('the same try twice is the same try', a.score() === b.score());
for (const [k, need] of [['kick', 3], ['teep', 1], ['flip2', 1]]) {
  let falls = 0;
  for (let i = 0; i < 20; i++) falls += play(k, Float64Array.from(trained[k].W), { seed: 500 + i, level: 2 }).fell;
  ok(`trained ${k}, 20 tries it never saw, with shoves`, falls <= need, `${falls} falls`);
}
const l = new Learner('kick');
for (let g = 0; g < 28; g++) { const d = l.ask(l.gen + 1), nu = l.noise(); l.tell(d, d.map((x) => [1, -1].map((s) => Learner.run('kick', l.W, x, s, nu, l.gen, 0)[0]))) }
const c = l.check(12);
ok('from nothing, a short practice beats its first try by half or more', c.s > zero.score() * 1.5, `${zero.score().toFixed(0)} to ${c.s}, ${l.tries} tries, falls ${Math.round(c.f * 100)}%`);
process.exit(bad ? 1 : 0);
