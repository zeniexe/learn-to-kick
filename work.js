// One worker. It gets a list of small changes, tries each one in the physics both ways, and says how it went.
importScripts('body.js', 'learn.js', 'tricks.js');
onmessage = ({ data: m }) => {
  const W = Float64Array.from(m.W), R = [];
  let falls = 0;
  for (const a of m.d) {
    const p = Gym.Learner.run(m.k, W, a, 1, m.nu, m.seed, m.level), q = Gym.Learner.run(m.k, W, a, -1, m.nu, m.seed, m.level);
    R.push([p[0], q[0]]);
    falls += p[1] + q[1];
  }
  postMessage({ R, falls });
};
