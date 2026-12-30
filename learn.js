// What it is trying to learn, how it is judged, and how it gets better.
// It starts with an idea of the move, the same way you know what walking looks like. Doing it without falling is the part it has to find by itself, by trying small changes and keeping what works.
(function (G) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./body.js') : G.GymBody,
    { Body, N } = S;
  const RD = Math.PI / 180,
    H = 1 / 240,
    EVERY = 4;
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x),
    fr = (x) => x - Math.floor(x);
  // a smooth line through [when, degrees] points. loop: the end runs into the start
  function curve(K, loop) {
    const n = K.length,
      X = K.map((k) => k[0]),
      Y = K.map((k) => k[1] * RD);
    const P = 1;
    const m = [];
    for (let i = 0; i < n; i++) {
      const a = i ? i - 1 : loop ? n - 1 : 0,
        b = i < n - 1 ? i + 1 : loop ? 0 : n - 1,
        xa = X[a] - (loop && !i ? P : 0),
        xb = X[b] + (loop && i === n - 1 ? P : 0);
      m.push((Y[b] - Y[a]) / (xb - xa || 1));
    }
    return (t) => {
      if (loop) t = fr(t);
      else t = cl(t, X[0], X[n - 1]);
      let i = 0;
      while (i < n - 1 && X[i + 1] <= t) i++;
      if (i === n - 1 && !loop) return Y[i];
      let j = (i + 1) % n,
        x0 = X[i],
        x1 = i === n - 1 ? X[0] + 1 : X[j];
      if (loop && t < X[0]) {
        i = n - 1;
        j = 0;
        x0 = X[i] - 1;
        x1 = X[0];
      }
      const d = x1 - x0 || 1,
        s = (t - x0) / d,
        s2 = s * s,
        s3 = s2 * s;
      return (
        (2 * s3 - 3 * s2 + 1) * Y[i] +
        (s3 - 2 * s2 + s) * d * m[i] +
        (-2 * s3 + 3 * s2) * Y[j] +
        (s3 - s2) * d * m[j]
      );
    };
  }
  // how a person's joints move through one step. Hip, knee, ankle, arm, elbow. 0 is the heel coming down
  const step = (hip, knee, ank, arm, elb) => [hip, knee, ank, arm, elb].map((k) => curve(k, true));
  const WALK = step(
    [
      [0, 24],
      [0.12, 20],
      [0.3, 4],
      [0.5, -11],
      [0.62, -4],
      [0.75, 17],
      [0.87, 27],
    ],
    [
      [0, -4],
      [0.14, -17],
      [0.4, -5],
      [0.52, -14],
      [0.64, -46],
      [0.73, -60],
      [0.86, -30],
      [0.96, -4],
    ],
    [
      [0, 1],
      [0.07, -6],
      [0.3, 6],
      [0.46, 11],
      [0.62, -17],
      [0.76, -1],
      [0.9, 2],
    ],
    [
      [0, -20],
      [0.5, 18],
    ],
    [
      [0, 14],
      [0.5, 34],
    ],
  );
  const RUN = step(
    [
      [0, 30],
      [0.15, 18],
      [0.34, -12],
      [0.45, -14],
      [0.62, 18],
      [0.8, 48],
      [0.92, 42],
    ],
    [
      [0, -18],
      [0.13, -40],
      [0.32, -18],
      [0.5, -62],
      [0.66, -104],
      [0.82, -70],
      [0.95, -22],
    ],
    [
      [0, 2],
      [0.13, 18],
      [0.33, -20],
      [0.5, -14],
      [0.7, 2],
      [0.9, 4],
    ],
    [
      [0, -42],
      [0.5, 28],
    ],
    [
      [0, 82],
      [0.5, 98],
    ],
  );
  const sneak = step(
    [
      [0, 46],
      [0.2, 40],
      [0.5, 8],
      [0.62, 14],
      [0.78, 52],
      [0.9, 54],
    ],
    [
      [0, -38],
      [0.2, -52],
      [0.5, -40],
      [0.64, -74],
      [0.78, -92],
      [0.93, -48],
    ],
    [
      [0, 6],
      [0.2, 16],
      [0.5, 18],
      [0.62, -4],
      [0.8, 6],
      [0.95, 6],
    ],
    [
      [0, 4],
      [0.5, 26],
    ],
    [
      [0, 60],
      [0.5, 78],
    ],
  );
  // one time moves: degrees for each joint at certain seconds. c chest, h k a right leg, H K A left leg, s e right arm, S E left arm
  const G0 = { c: -6, h: -8, k: -14, a: 4, H: 24, K: -22, A: -2, s: 38, e: 128, S: 52, E: 112 },
    once = (T, F) => {
      const J = ['', 'c', 'h', 'k', 'a', 'H', 'K', 'A', 's', 'e', 'S', 'E'],
        C = J.map((j) =>
          j
            ? curve(
                [[0, G0[j]], ...F.filter((f) => f[1][j] != null).map((f) => [f[0] / T, f[1][j]]), [1, G0[j]]],
                false,
              )
            : () => 0,
        );
      return (t, o) => {
        for (let i = 1; i < N; i++) o[i] = C[i](t / T);
      };
    };
  const front = once(1.5, [
    [0.28, { h: 78, k: -104, a: 2, H: 10, K: -16, A: 6, c: -4, s: 30, S: 62 }],
    [0.46, { h: 92, k: -8, a: -6, H: -4, K: -10, A: 6, c: 14, s: 12, e: 96, S: 70 }],
    [0.58, { h: 86, k: -20, c: 12 }],
    [0.74, { h: 72, k: -96, H: 8, K: -16, A: 5, c: -2, s: 36, e: 124 }],
    [1.08, { h: 0, k: -22, a: 6, H: 22, K: -20 }],
  ]);
  const jab = once(1.3, [
    [0.16, { S: 46, E: 120, c: -2, h: -10, k: -18 }],
    [0.3, { S: 92, E: 4, c: -14, H: 30, K: -28, s: 42, e: 132 }],
    [0.44, { S: 54, E: 108, c: -4 }],
    [0.62, { s: 94, e: 4, S: 50, E: 122, c: -22, h: -26, k: -8, a: -10, H: 34, K: -34 }],
    [0.8, { s: 44, e: 122, S: 52, E: 112, c: -8, h: -10, k: -14, a: 3, H: 26, K: -24 }],
  ]);
  const knee = once(1.4, [
    [0.3, { h: 20, k: -60, c: -10, s: 60, S: 70, e: 70, E: 70 }],
    [0.5, { h: 112, k: -118, a: -20, H: -6, K: -8, A: -6, c: 10, s: 16, S: 20, e: 100, E: 100 }],
    [0.7, { h: 80, k: -90, H: 4, K: -14, A: 4, c: 0 }],
    [1.05, { h: -4, k: -16, a: 4 }],
  ]);
  // a second set: how it carries itself, how it fights on the move, and what it does when somebody swings at it
  const swag = step(
    [
      [0, 22],
      [0.12, 18],
      [0.32, 1],
      [0.52, -13],
      [0.64, -3],
      [0.77, 20],
      [0.9, 26],
    ],
    [
      [0, -3],
      [0.14, -13],
      [0.42, -3],
      [0.54, -16],
      [0.66, -48],
      [0.75, -56],
      [0.88, -24],
      [0.97, -3],
    ],
    [
      [0, 3],
      [0.07, -5],
      [0.32, 5],
      [0.48, 11],
      [0.64, -16],
      [0.78, 0],
      [0.9, 4],
    ],
    [
      [0, -30],
      [0.5, 24],
    ],
    [
      [0, 12],
      [0.5, 42],
    ],
  );
  const limpA = step(
      [
        [0, 18],
        [0.2, 14],
        [0.45, 0],
        [0.6, 2],
        [0.78, 20],
        [0.92, 22],
      ],
      [
        [0, -20],
        [0.2, -26],
        [0.45, -20],
        [0.62, -40],
        [0.78, -52],
        [0.93, -24],
      ],
      [
        [0, 2],
        [0.3, 8],
        [0.5, 8],
        [0.65, -6],
        [0.85, 2],
      ],
      [
        [0, -8],
        [0.5, 10],
      ],
      [
        [0, 40],
        [0.5, 50],
      ],
    ),
    limpB = step(
      [
        [0, 26],
        [0.2, 16],
        [0.45, -6],
        [0.6, -8],
        [0.72, 10],
        [0.88, 28],
      ],
      [
        [0, -6],
        [0.2, -14],
        [0.45, -6],
        [0.6, -22],
        [0.74, -58],
        [0.92, -16],
      ],
      [
        [0, 0],
        [0.3, 8],
        [0.5, 12],
        [0.64, -14],
        [0.8, 0],
      ],
      [
        [0, 4],
        [0.5, 14],
      ],
      [
        [0, 96],
        [0.5, 104],
      ],
    );
  const grd = step(
      [
        [0, 24],
        [0.2, 16],
        [0.45, -4],
        [0.6, 2],
        [0.78, 24],
        [0.9, 26],
      ],
      [
        [0, -20],
        [0.2, -28],
        [0.45, -20],
        [0.62, -42],
        [0.76, -52],
        [0.92, -26],
      ],
      [
        [0, 4],
        [0.3, 10],
        [0.5, 8],
        [0.64, -8],
        [0.82, 2],
      ],
      [
        [0, 40],
        [0.5, 54],
      ],
      [
        [0, 122],
        [0.5, 112],
      ],
    ),
    bk = grd.map((f) => (t) => f(-t));
  const teep = once(1.4, [
    [0.26, { h: 96, k: -112, a: 14, H: 8, K: -14, c: 2 }],
    [0.44, { h: 88, k: -6, a: 8, H: -10, K: -6, A: -4, c: 20, s: 20, e: 100 }],
    [0.58, { h: 84, k: -16, c: 16 }],
    [0.76, { h: 66, k: -84, H: 8, K: -16, A: 4, c: 0 }],
    [1.05, { h: 0, k: -20, a: 5 }],
  ]);
  const upper = once(1.2, [
    [0.22, { c: -26, h: 26, k: -62, a: 18, H: 44, K: -62, A: 16, s: 2, e: 70, S: 60, E: 118 }],
    [0.42, { c: 10, h: -6, k: -6, a: -16, H: 18, K: -12, A: -4, s: 112, e: 88 }],
    [0.54, { s: 122, e: 80, c: 12 }],
    [0.8, { c: -6, s: 44, e: 124 }],
  ]);
  const duck = once(1.1, [
    [0.2, { c: -26, h: 70, k: -98, a: 22, H: 88, K: -100, A: 18, s: 70, e: 138, S: 76, E: 134 }],
    [0.52, { c: -26, h: 70, k: -98, a: 22, H: 88, K: -100, A: 18, s: 70, e: 138, S: 76, E: 134 }],
    [0.8, { c: -6, h: 2, k: -24, a: 6, H: 30, K: -28 }],
  ]);
  const cover = once(1.2, [
    [0.14, { s: 96, e: 142, S: 100, E: 142, c: -16, h: 2, k: -28, a: 9, H: 34, K: -38, A: 3 }],
    [0.78, { s: 96, e: 142, S: 100, E: 142, c: -16, h: 2, k: -28, a: 9, H: 34, K: -38, A: 3 }],
    [1.0, { s: 40, e: 126, S: 54, E: 112, c: -6 }],
  ]);
  const leap = once(1.5, [
    [0.3, { c: -34, h: 72, k: -104, a: 26, H: 76, K: -104, A: 26, s: -50, e: 10, S: -50, E: 10 }],
    [0.48, { c: 0, h: -6, k: -4, a: -40, H: -4, K: -4, A: -40, s: 150, e: 10, S: 150, E: 10 }],
    [0.66, { h: 40, k: -60, a: 0, H: 44, K: -60, A: 0, s: 120, S: 120 }],
    [0.88, { h: 30, k: -40, a: 8, H: 34, K: -40, A: 8, c: -10, s: 50, S: 56, e: 60, E: 60 }],
    [1.02, { c: -24, h: 52, k: -78, a: 20, H: 58, K: -78, A: 18 }],
    [1.3, { c: -6 }],
  ]);
  const fknee = once(1.6, [
    [0.28, { c: -24, h: 20, k: -60, a: 16, H: 60, K: -84, A: 22, s: -30, S: -20, e: 50, E: 50 }],
    [0.5, { h: 112, k: -124, a: -10, H: -14, K: -4, A: -36, c: 4, s: 20, S: 96, e: 90, E: 90 }],
    [0.72, { h: 90, k: -100, H: 10, K: -24, A: 0 }],
    [0.98, { h: 30, k: -50, a: 8, H: 40, K: -54, A: 12, c: -18 }],
    [1.35, { c: -6 }],
  ]);
  const flip = once(1.7, [
    [0.32, { c: -30, h: 78, k: -108, a: 28, H: 78, K: -108, A: 28, s: -60, e: 6, S: -60, E: 6 }],
    [0.52, { c: 14, h: -14, k: -4, a: -44, H: -14, K: -4, A: -44, s: 172, e: 6, S: 172, E: 6 }],
    [0.68, { c: -20, h: 118, k: -132, a: 0, H: 118, K: -132, A: 0, s: 70, e: 60, S: 70, E: 60 }],
    [0.92, { c: -20, h: 112, k: -120, H: 112, K: -120, s: 60, S: 60, e: 60, E: 60 }],
    [1.1, { c: -4, h: 28, k: -36, a: 6, H: 32, K: -36, A: 6, s: 60, S: 60, e: 40, E: 40 }],
    [1.24, { c: -26, h: 62, k: -88, a: 22, H: 66, K: -88, A: 20 }],
    [1.5, { c: -6 }],
  ]);
  // kind: loop or once. v how fast it should travel, T one round of it, hit what lands and where
  const MOVES = {
    walk: { name: 'Walking', kind: 'loop', ref: WALK, v: 1.3, T: 1.12, lean: -3, secs: 9 },
    run: { name: 'Running', kind: 'loop', ref: RUN, v: 2.9, T: 0.74, lean: -9, secs: 7 },
    sneak: { name: 'Stalking', kind: 'loop', ref: sneak, v: 0.72, T: 1.5, lean: -22, secs: 9 },
    kick: {
      name: 'Front kick',
      kind: 'once',
      ref: front,
      T: 1.5,
      secs: 3.2,
      hit: { tip: 'footR', x: 0.86, y: 1.02, at: 0.47, v: 7 },
    },
    jabcross: {
      name: 'Jab, cross',
      kind: 'once',
      ref: jab,
      T: 1.3,
      secs: 2.8,
      hit: { tip: 'handL', x: 0.62, y: 1.42, at: 0.3, v: 5.5 },
      hit2: { tip: 'handR', x: 0.62, y: 1.42, at: 0.62, v: 6 },
    },
    knee: {
      name: 'Knee strike',
      kind: 'once',
      ref: knee,
      T: 1.4,
      secs: 3.0,
      hit: { tip: 'kneeR', x: 0.48, y: 1.05, at: 0.5, v: 4.5 },
    },
    swagger: { name: 'Swagger', kind: 'loop', ref: swag, v: 1.05, T: 1.3, lean: 4, secs: 9 },
    limp: {
      name: 'Walking hurt',
      kind: 'loop',
      ref: limpA,
      ref2: limpB,
      v: 0.62,
      T: 1.35,
      lean: -16,
      secs: 9,
    },
    advance: { name: 'Closing in', kind: 'loop', ref: grd, v: 0.72, T: 0.92, lean: -7, secs: 8, stance: 1 },
    retreat: { name: 'Backing up', kind: 'loop', ref: bk, v: -0.6, T: 0.92, lean: -4, secs: 8, stance: 1 },
    guard: { name: 'Holding his ground', kind: 'once', ref: once(1.0, []), T: 1.0, secs: 6, stand: 2.2 },
    cover: { name: 'Block', kind: 'once', ref: cover, T: 1.2, secs: 2.6, stand: 1.6 },
    duck: { name: 'Duck', kind: 'once', ref: duck, T: 1.1, secs: 2.6 },
    teep: {
      name: 'Push kick',
      kind: 'once',
      ref: teep,
      T: 1.4,
      secs: 3.0,
      hit: { tip: 'heelR', x: 0.88, y: 0.98, at: 0.46, v: 5.5 },
    },
    uppercut: {
      name: 'Uppercut',
      kind: 'once',
      ref: upper,
      T: 1.2,
      secs: 2.8,
      hit: { tip: 'handR', x: 0.42, y: 1.5, at: 0.44, v: 6, up: 1 },
    },
    leap: { name: 'Leap', kind: 'once', ref: leap, T: 1.5, secs: 3.2, air: 0.3, str: 1.35 },
    flyknee: {
      name: 'Flying knee',
      kind: 'once',
      ref: fknee,
      T: 1.6,
      secs: 3.2,
      air: 0.18,
      str: 1.35,
      hit: { tip: 'kneeR', x: 0.55, y: 1.25, at: 0.52, v: 5 },
    },
    flip: { name: 'Backflip', kind: 'once', ref: flip, T: 1.7, secs: 3.2, air: 0.35, str: 1.6, spin: 1 },
  };
  const SZ = { loop: [14, 6], once: [21, 12] };
  const size = (k) => SZ[MOVES[k].kind][0] * SZ[MOVES[k].kind][1];
  // a repeatable dice, so two tries can face the very same shoves
  const dice = (s) => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  class Try {
    constructor(k, W, { seed = 1, level = 0, push = true } = {}) {
      this.k = k;
      this.m = MOVES[k];
      this.W = W;
      this.b = m9(this.m) ? new S.Blade.Body() : new Body();
      this.r = dice(seed);
      this.level = level;
      this.push = push;
      this.o = new Float64Array(24);
      this.g = new Float64Array(13);
      this.yw = 0;
      this.wz = 0;
      this.air = 0;
      this.off = 0;
      this.H = this.m.hits ? this.m.hits.map(() => 0) : null;
      this.t = 0;
      this.n = 0;
      this.sum = 0;
      this.max = 0;
      this.done = false;
      this.fell = false;
      this.best = 0;
      this.best2 = 0;
      this.hitAt = 0;
      this.style = 0;
      this.px = 0;
      this.pend = 0;
      const J = new Float64Array(13);
      this.ph = this.m.kind === 'loop' ? 0.0 : 0;
      this.ref(this.ph, J);
      const j = this.r;
      const mess = this.m.kind === 'once' && this.push ? 0.1 + level * 0.02 : 0.06;
      for (let i = 1; i < N; i++) J[i] += (j() - 0.5) * mess;
      let v0 = this.m.v * (0.85 + 0.2 * j());
      if (this.m.kind === 'loop') J[0] = this.m.lean * RD * 0.5;
      if (this.m.stance && push && j() < 0.65) {
        MOVES.guard.ref(0, J);
        J[0] = (j() - 0.5) * 0.2;
        for (let i = 1; i < N; i++) J[i] += (j() - 0.5) * 0.16;
        v0 = (j() - 0.5) * 0.6;
        this.ph = j();
      }
      this.b.set(J, 0, this.m.kind === 'loop' ? v0 : push ? (j() - 0.5) * (0.2 + level * 0.08) : 0);
      this.b.str = this.m.str || 1;
      this.top = 0;
      this.y0 = this.b.q[1];
      this.x0 = 0;
      this.next = 1.2 + j() * 1.4;
    }
    ref(t, o) {
      const m = this.m;
      if (m.kind === 'once') {
        m.ref(Math.min(m.T, t), o);
        return;
      }
      const R = m.ref,
        a = fr(t),
        b = fr(t + 0.5);
      const L = m.ref2 || R;
      o[1] = m.lean * RD;
      o[2] = R[0](a);
      o[3] = R[1](a);
      o[4] = R[2](a);
      o[5] = L[0](b);
      o[6] = L[1](b);
      o[7] = L[2](b);
      o[8] = R[3](a);
      o[9] = R[4](a);
      o[10] = L[3](b);
      o[11] = L[4](b);
    }
    think() {
      const { b, m, W, o, g } = this,
        q = b.q,
        v = b.v;
      this.ref(this.ph, g);
      b.trig();
      const fR = b.pt(S.CH[0]),
        fL = b.pt(S.CH[2]),
        pit = q[2],
        w = v[2],
        cR = b.nf[0] + b.nf[1] > 30 ? 1 : 0,
        cL = b.nf[2] + b.nf[3] > 30 ? 1 : 0;
      if (m.kind === 'loop') {
        const O = 14;
        let dp = 0;
        for (let s = 0; s < 2; s++) {
          const p = (this.ph + (s ? 0.5 : 0)) * 6.28318,
            me = s ? fL : fR,
            ot = s ? fR : fL;
          o[0] = 1;
          o[1] = pit * 2;
          o[2] = w * 0.3;
          o[3] = v[0] - m.v;
          o[4] = v[1];
          o[5] = (q[1] - 0.95) * 4;
          o[6] = me[0] - q[0];
          o[7] = ot[0] - q[0];
          o[8] = s ? cL : cR;
          o[9] = s ? cR : cL;
          o[10] = Math.sin(p);
          o[11] = Math.cos(p);
          o[12] = Math.sin(2 * p);
          o[13] = Math.cos(2 * p);
          for (let c = 0; c < 6; c++) {
            let y = 0;
            for (let i = 0; i < O; i++) y += W[c * O + i] * o[i];
            y = cl(y, -0.9, 0.9);
            if (c < 3) g[(s ? 5 : 2) + c] += y;
            else if (c === 3) g[1] += y * 0.5;
            else if (c === 4) dp += y * 0.5;
            else g[s ? 10 : 8] += y * 0.6;
          }
        }
        this.rate = (1 + cl(dp, -0.4, 0.4)) / m.T;
      } else {
        const O = 21,
          p = Math.min(1.15, this.t / m.T) * 3.14159,
          af = this.t > m.T ? 1 : 0;
        const cx = this.com();
        o[0] = 1;
        o[1] = pit * 2;
        o[2] = w * 0.3;
        o[3] = v[0];
        o[4] = v[1];
        o[5] = (q[1] - 0.93) * 4;
        o[6] = fR[0] - q[0];
        o[7] = fL[0] - q[0];
        o[8] = fR[1];
        o[9] = fL[1];
        o[10] = cR;
        o[11] = cL;
        for (let i = 0; i < 4; i++) {
          o[12 + i * 2] = Math.sin(p * (i + 1));
          o[13 + i * 2] = Math.cos(p * (i + 1));
        }
        o[20] = (cx - fL[0]) * 2;
        if (m.trick) {
          const S = (m.spins || 0) * 6.28318;
          o[1] = cl((pit - S) * 0.55, -3, 3);
          o[18] = Math.sin(pit);
          o[19] = Math.cos(pit);
        }
        for (let c = 0; c < 12; c++) {
          let y = 0;
          for (let i = 0; i < O; i++) y += W[c * O + i] * o[i];
          y = cl(y, -0.9, 0.9);
          if (!c) this.y0c = y;
          else if (m.sword && c > 9) g[c === 10 ? 12 : 10] += y * (c === 10 ? 0.8 : 0.3);
          else g[c] += y * (c > 7 ? 0.7 : 1);
        }
      }
      for (let i = 1; i < b.goal.length; i++) b.goal[i] = g[i];
    }
    // turning around its own middle. On the ground its feet can push it round, but only as hard as they grip. In the air nothing can:
    // it keeps the spin it left with, faster with its arms and legs pulled in, slower with them out. Too little and it lands facing the wrong way
    twist() {
      const m = this.m,
        b = this.b,
        q = b.q,
        t = this.t;
      let I = 0.42;
      const px = Math.sin(q[3]),
        py = Math.cos(q[3]);
      for (let i = 2; i < 12; i++) {
        const c = b.pt(S.CMC[i]),
          dx = c[0] - q[0],
          dy = c[1] - q[1],
          d = dx * py + dy * px;
        I += S.MS[i] * (d * d + 0.012);
      }
      this.I = I;
      const f = b.nf[0] + b.nf[1] + b.nf[2] + b.nf[3];
      if (f > 40) {
        const h = 0.02,
          r0 = m.tw(t),
          r1 = m.tw(t + h),
          w = (r1 - r0) / h,
          mx = Math.min(f * 0.1, 150 * (m.str || 1));
        let tq = I * (170 * (r0 - this.yw) + 24 * (w - this.wz)) + (this.y0c || 0) * 110;
        tq = cl(tq, -mx, mx);
        this.wz += (tq / I) * H;
        this.L = this.wz * I;
      } else {
        if (this.L === undefined) this.L = this.wz * I;
        this.wz = this.L / I;
      }
      this.yw += this.wz * H;
    }

    com() {
      const b = this.b,
        q = b.q;
      let x = 0;
      for (const k of ['chest']) x += b.pt(S.TIP[k])[0];
      return (x + q[0] * 2) / 3;
    }
    // one sixtieth of a second: decide, move, get judged
    tick() {
      if (this.done) return;
      const { b, m } = this;
      this.think();
      if (this.push && this.level > 0 && this.t > this.next) {
        this.px =
          (this.r() < 0.5 ? -1 : 1) * (8 + this.level * 15) * (this.m.stand || 1) * (0.7 + this.r() * 0.6);
        this.pend = 0.12;
        this.next = this.t + 1.3 + this.r() * 1.6;
      }
      const w0 = b.work;
      for (let i = 0; i < EVERY; i++) {
        b.step(H, this.pend > 0 ? this.px * 6 : 0, 0);
        this.pend -= H;
        if (m.kind === 'loop') this.ph += this.rate * H;
        else this.ph += H;
        this.t += H;
        if (m.tw) this.twist();
        if (m.hit || m.hits) this.strike();
      }
      this.n++;
      const q = b.q,
        v = b.v;
      b.trig();
      const head = b.pt(S.TIP.head)[1];
      let e = 0;
      const J = this.J || (this.J = new Float64Array(N));
      this.ref(this.ph, J);
      for (let i = 1; i < N; i++) {
        const d = b.joint(i) - J[i];
        e += d * d * (i < 8 ? 1 : 0.35);
      }
      const like = Math.exp(-e * (m.trick ? 0.9 : 1.7)),
        up2 = m.spin || m.spins ? this.turn() : q[2],
        pw = (b.work - w0) / (EVERY * H);
      let r, mx;
      if (m.kind === 'loop') {
        const dv = (v[0] - m.v) / (0.3 + m.v * 0.18);
        r =
          0.5 +
          1.2 * Math.exp(-dv * dv) +
          2.4 * like +
          0.35 * Math.exp(-q[2] * q[2] * 14) -
          Math.min(0.6, pw * 0.00028);
        mx = 4.45;
      } else {
        const af = this.t > m.T,
          still = Math.exp(
            -(
              v[0] * v[0] +
              q[0] * q[0] * (m.air ? 0.6 : 2.2) +
              v[2] * v[2] * 0.05 +
              (m.spin ? up2 * up2 * 3 : 0)
            ),
          );
        r =
          0.5 +
          2.4 * like +
          (af ? 1.2 * still : m.spin ? 0.2 : 0.35 * Math.exp(-q[2] * q[2] * 6)) -
          Math.min(0.4, pw * 0.0002);
        mx = af ? 4.1 : 3.25;
      }
      if (m.trick) return this.trick(r, mx, like, head);
      this.style += like;
      if (m.air) this.top = Math.max(this.top, q[1] - this.y0);
      this.sum += r;
      this.max += mx;
      const wild = m.spin && this.t < 1.35,
        ok = wild
          ? q[1] > 0.42
          : m.k0 === 'duck' || this.k === 'duck' || this.k === 'leap' || this.k === 'flyknee' || m.spin
            ? q[1] > 0.36 && head > 0.72 && Math.abs(m.spin ? this.turn() : q[2]) < 1.3
            : q[1] > 0.55 && head > 1.02 && Math.abs(q[2]) < 1.15;
      if (!ok || q[1] !== q[1]) {
        this.done = this.fell = true;
      }
      if (this.t >= m.secs) this.done = true;
    }
    // a trick is judged on what it is: did it go all the way round, did it hit, did it stick it
    trick(r, mx, like, head) {
      const { b, m } = this,
        q = b.q,
        t = this.t;
      this.style += like;
      this.sum += r;
      this.max += mx;
      this.top = Math.max(this.top, q[1] - this.y0);
      const f = b.nf[0] + b.nf[1] + b.nf[2] + b.nf[3];
      if (f <= 0) this.off += 1 / 60;
      if (m.tw) {
        const e = this.yw - m.tw(t);
        this.ye = (this.ye || 0) + Math.min(4, e * e);
      }
      const wild = m.wild && t > m.wild[0] && t < m.wild[1],
        tr = this.turn(),
        yo =
          m.tw && t > (m.land || 9) && f > 40 && !this.sat
            ? ((this.sat = 1), Math.abs(this.yw - m.tw(t)))
            : 0;
      const bad =
        b.nf[9] > 0 ||
        (b.nf[8] > 0 && !m.sit) ||
        q[1] !== q[1] ||
        yo > 1.35 ||
        (wild
          ? q[1] < 0.34
          : q[1] < (m.low || 0.42) ||
            head < (m.lowhead || 0.7) ||
            Math.abs(tr) > (m.tilt || 1.25) ||
            (m.spins && t > (m.wild ? m.wild[1] : 0) && Math.abs(q[2] - m.spins * 6.28318) > 1.4));
      if (bad) this.done = this.fell = true;
      if (t >= m.secs) this.done = true;
    }
    // how far round it is from standing up, whole turns taken off
    turn() {
      const a = this.b.q[2];
      return a - Math.round(a / 6.28318) * 6.28318;
    }
    strike() {
      const m = this.m,
        b = this.b;
      if (m.hits) {
        for (let i = 0; i < m.hits.length; i++) {
          const h = m.hits[i];
          if (Math.abs(this.t - h.at) > (h.win || 0.13)) continue;
          b.trig();
          const c = (m.sword ? S.Blade : S).TIP[h.tip],
            p = b.pt(c),
            v = b.vel(c),
            D = h.dir || [1, 0],
            d = Math.hypot(p[0] - (h.rel ? b.q[0] : 0) - h.x, p[1] - h.y),
            s =
              ((0.8 * Math.exp(-d * d * (h.k || 7)) + 0.2 * Math.exp(-d * 1.6)) *
                Math.max(0, v[0] * D[0] + v[1] * D[1])) /
              h.v;
          if (s > this.H[i]) {
            this.H[i] = s;
            this.best = Math.max(...this.H);
            this.hitAt = this.t;
            this.force = Math.max(this.force || 0, Math.hypot(v[0], v[1]));
          }
        }
        return;
      }
      for (const [k, h] of [
        ['best', m.hit],
        ['best2', m.hit2],
      ]) {
        if (!h || Math.abs(this.t - h.at) > 0.13) continue;
        b.trig();
        const p = b.tip(h.tip),
          v = b.tipv(h.tip),
          d = Math.hypot(p[0] - b.q[0] - h.x * 0.0 - h.x, p[1] - h.y),
          s = (Math.exp(-d * d * 16) * Math.max(0, h.up ? v[1] * 0.8 + v[0] * 0.3 : v[0])) / h.v;
        if (s > this[k]) {
          this[k] = s;
          if (k === 'best') this.hitAt = this.t;
          this.force = Math.max(this.force || 0, v[0]);
        }
      }
    }
    // 0 to 100. Falling costs it everything it had left to do
    score() {
      const m = this.m,
        full = m.secs * 60;
      if (m.trick) {
        const P = [],
          b = this.b,
          fl = this.fell;
        P.push([0.3, this.sum / ((this.max / this.n) * full || 1)], [0.16, fl ? 0 : 1]);
        if (m.spins) {
          const w = b.q[2] / (6.28318 * m.spins);
          P.push([0.34, Math.max(0, 1 - Math.abs(1 - w)) * (fl ? 0.8 : 1)]);
        }
        if (m.air) P.push([0.12, Math.min(1.05, this.off / m.air) * (fl ? 0.7 : 1)]);
        if (m.tw) {
          const e = (this.yw - m.tw(Math.min(this.t, m.T + 0.3))) / 0.5,
            p = m.land && !this.sat ? 0.25 : 1;
          P.push(
            [0.12, Math.exp(-e * e) * p * (fl ? 0.6 : 1)],
            [0.16, Math.exp(-(this.ye || 0) / this.n / 0.12) * (fl ? 0.6 : 1)],
          );
        }
        if (this.H)
          P.push([
            0.34,
            Math.min(1.1, this.H.reduce((a, x) => a + Math.min(1.1, x), 0) / this.H.length) * (fl ? 0.5 : 1),
          ]);
        let a = 0,
          w = 0;
        for (const [k, v] of P) {
          a += k * v;
          w += k;
        }
        return Math.max(0, Math.min(100, (a / w) * 100));
      }
      let s = this.sum / ((this.max / this.n) * full || 1);
      if (m.hit) {
        const h = Math.min(1.25, (this.best + (m.hit2 ? this.best2 : this.best)) / 2);
        s = s * 0.62 + h * 0.38 * (this.fell ? 0.4 : 1);
      }
      if (m.air && !m.spin) s = s * 0.7 + 0.3 * Math.min(1.1, this.top / m.air) * (this.fell ? 0.4 : 1);
      if (m.spin) {
        const w = Math.max(0, this.b.q[2]) / 6.28318;
        s = s * 0.45 + 0.4 * Math.min(1, w) * (this.fell ? 0.75 : 1) + 0.15 * Math.min(1, this.top / m.air);
      }
      return Math.max(0, Math.min(100, s * 100));
    }
  }
  const m9 = (m) => !!m.sword;
  const play = (k, W, o) => {
    const t = new Try(k, W, o);
    while (!t.done) t.tick();
    return t;
  };
  // getting better. Shake every number in its head a little one way and the other way, see which way fell less, lean that way
  const m0 = (k) => MOVES[k].kind === 'loop';
  class Learner {
    constructor(k, s = {}) {
      this.k = k;
      this.n = size(k);
      this.W = Float64Array.from(s.W || new Array(this.n).fill(0));
      this.gen = s.gen || 0;
      this.tries = s.tries || 0;
      this.falls = s.falls || 0;
      this.level = s.level || 0;
      this.hist = s.hist || [];
      this.first = s.first || null;
      this.clips = s.clips || [];
      this.vm = new Float64Array(this.n);
      this.good = 0;
      this.dirs = 20;
      this.top = 10;
    }
    ask(seed) {
      const r = dice(seed * 7919 + 13),
        d = [];
      const g = () => {
        let u = 0,
          v = 0;
        while (!u) u = r();
        v = r();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.28318 * v);
      };
      for (let i = 0; i < this.dirs; i++) {
        const a = new Float64Array(this.n);
        for (let j = 0; j < this.n; j++) a[j] = g();
        d.push(a);
      }
      return d;
    }
    noise() {
      return (0.045 * (MOVES[this.k].nu || 1)) / (1 + this.level * 0.12);
    }
    static run(k, W, a, sg, nu, seed, level) {
      const n = W.length,
        X = new Float64Array(n);
      for (let i = 0; i < n; i++) X[i] = W[i] + a[i] * nu * sg;
      let s = 0,
        f = 0;
      for (let e = 0; e < 2; e++) {
        const t = play(k, X, { seed: seed * 31 + e, level });
        s += t.score();
        f += t.fell ? 1 : 0;
      }
      return [s / 2, f];
    }
    tell(d, R) {
      // R: [plus, minus] for every direction
      const o = d
        .map((a, i) => [Math.max(R[i][0], R[i][1]), i])
        .sort((x, y) => y[0] - x[0])
        .slice(0, this.top);
      let m = 0,
        s2 = 0;
      for (const [, i] of o) m += R[i][0] + R[i][1];
      m /= 2 * o.length;
      for (const [, i] of o) s2 += (R[i][0] - m) ** 2 + (R[i][1] - m) ** 2;
      const sd = Math.sqrt(s2 / (2 * o.length)) + 1.2,
        al = (0.055 * (MOVES[this.k].nu || 1)) / (o.length * sd);
      for (let j = 0; j < this.n; j++) {
        let g = 0;
        for (const [, i] of o) g += (R[i][0] - R[i][1]) * d[i][j];
        this.vm[j] = this.vm[j] * 0.6 + al * g * 0.55;
        this.W[j] += this.vm[j];
      }
      this.gen++;
      this.tries += d.length * 4;
    }
    // how good is it right now, on shoves it has not felt before
    check(n = 6) {
      let s = 0,
        f = 0,
        st = 0,
        fo = 0,
        last;
      for (let i = 0; i < n; i++) {
        const t = play(this.k, this.W, { seed: 90000 + this.gen * 17 + i, level: this.level });
        s += t.score();
        f += t.fell ? 1 : 0;
        st += t.style / t.n;
        fo = Math.max(fo, t.force || 0);
        last = t;
      }
      const o = {
        g: this.gen,
        s: +(s / n).toFixed(1),
        f: f / n,
        l: this.level,
        st: +(st / n).toFixed(2),
        v: +fo.toFixed(1),
      };
      this.hist.push(o);
      // the hard ones are easy to lose. If it keeps getting worse it goes back to the best way it found and works from there
      if (MOVES[this.k].trick) {
        const v = o.l * 100 + o.s - o.f * 30;
        if (!this.bw || v > this.bv) {
          this.bv = v;
          this.bw = this.W.slice();
          this.lost = 0;
        } else if (v < this.bv - 8 && ++this.lost >= 5) {
          this.W = this.bw.slice();
          this.vm.fill(0);
          this.lost = 0;
          this.bv -= 4;
          o.back = 1;
        }
      }
      if (this.hist.length > 400) this.hist = this.hist.filter((h, i) => i % 2 || i > 380);
      if (o.f === 0 && o.s > (m0(this.k) ? 78 : MOVES[this.k].trick ? 72 : 61)) {
        if (++this.good >= 2 && this.level < 12) {
          this.level++;
          this.good = 0;
          o.up = 1;
        }
      } else this.good = 0;
      return o;
    }
    save() {
      return {
        k: this.k,
        W: [...this.W].map((x) => +x.toFixed(5)),
        gen: this.gen,
        tries: this.tries,
        falls: this.falls,
        level: this.level,
        hist: this.hist,
      };
    }
  }
  // the finished move, as joint angles over time, so its real body can wear it
  function record(k, W, { secs, seed = 5 } = {}) {
    const t = new Try(k, W, { seed, level: 0, push: false }),
      m = t.m,
      F = [];
    while (!t.done) {
      t.tick();
      const b = t.b;
      F.push([
        +b.q[0].toFixed(4),
        +b.q[1].toFixed(4),
        ...Array.from({ length: N }, (_, i) => +b.joint(i).toFixed(3)),
        +(t.ph % 1).toFixed(3),
        ...(m.trick ? extra(t) : []),
      ]);
    }
    const o = {
      k,
      kind: m.kind,
      ...(m.trick ? { x3: 1 } : {}),
      ...(m.sword ? { sword: 1 } : {}),
      ...(m.hits ? { at: m.hits.map((h) => h.at) } : {}),
      fps: 60,
      fell: t.fell,
      score: +t.score().toFixed(1),
      v: m.v || 0,
      F,
    };
    if (m.kind === 'loop' && !t.fell) {
      const Z = [];
      for (let i = 1; i < F.length; i++) if (F[i][N + 2] < F[i - 1][N + 2] - 0.5) Z.push(i);
      const a = Z.at(-3),
        b = Z.at(-2),
        n = b - a,
        q = 8;
      if (n > 10) {
        const X = F.slice(a, b).map((f) => f.slice()),
          sp = (F[b][0] - F[a][0]) / n;
        for (let i = 0; i < q; i++) {
          const u = (1 - i / q) * 0.5,
            p = F[b + i],
            w = F[a - 1 - i] || F[a];
          for (let j = 1; j < N + 2; j++) {
            X[i][j] = X[i][j] * (1 - u) + p[j] * u;
            X[n - 1 - i][j] = X[n - 1 - i][j] * (1 - u) + w[j] * u;
          }
        }
        X.forEach((f, i) => {
          f[0] = +(f[0] - F[a][0] - sp * i).toFixed(4);
        });
        o.F = X;
        o.v = +(sp * 60).toFixed(3);
      }
    } else if (m.kind === 'once') o.F = F.slice(0, Math.round(Math.min(m.T + 0.45, m.secs) * 60));
    return o;
  }
  // everything the side view can not see: which way it is turned, how a kicking leg swings around instead of up, which way the blade is slanted
  const XK = ['ax', 'ro', 'tt', 'Ra', 'Rx', 'La', 'Lx', 'Sa', 'Sx', 'Ta', 'Tx', 'pl'],
    extra = (t) => {
      const m = t.m,
        X = m.x3 || {};
      return [
        +t.yw.toFixed(3),
        ...XK.map((k) => (X[k] ? +X[k](t.t).toFixed(3) : 0)),
        m.sword ? +t.b.joint(12).toFixed(3) : 0,
        m.sword && X.eg ? +X.eg(t.t).toFixed(2) : 0,
      ];
    };
  S.CMC = S.CM.map((c, i) => (i < 12 ? S.chain(i, c[0], c[1]) : null));
  G.Gym = { extra, once, MOVES, size, G0, RD, Try, play, Learner, record, dice, curve };
  if (typeof module !== 'undefined') {
    module.exports = G.Gym;
    require('./tricks.js');
  }
})(globalThis);
