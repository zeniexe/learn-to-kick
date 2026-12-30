// Learn a move in the terminal.   node train.mjs kick 20      (which move, how many seconds)
import { createRequire } from 'node:module';
const { MOVES, Learner, play } = createRequire(import.meta.url)('./learn.js');
const k = process.argv[2] || 'kick', secs = +process.argv[3] || 20;
if (!MOVES[k]) { console.log('Moves: ' + Object.keys(MOVES).join(' ')); process.exit(1) }
const l = new Learner(k), first = play(k, l.W, { seed: 3 }), t0 = Date.now();
console.log(`${MOVES[k].name}. First try: ${first.score().toFixed(0)} out of 100${first.fell ? `, fell after ${first.t.toFixed(1)} seconds` : ''}`);
while (Date.now() - t0 < secs * 1000) {
  const d = l.ask(l.gen + 1), nu = l.noise();
  l.tell(d, d.map((a) => [1, -1].map((s) => Learner.run(k, l.W, a, s, nu, l.gen, l.level)[0])));
  if (l.gen % 8 === 0) { const c = l.check(); console.log(`${String(l.tries).padStart(7)} tries   ${c.s} out of 100   falls ${Math.round(c.f * 100)}%   level ${l.level}`) }
}
