// The body it trains in. Real weights, real joints, real floor. Nothing in here is animated: muscles pull, the ground pushes back, and if it gets it wrong it falls.
// It is seen from the side, 12 bones, about its own size. The same file runs in the training workers and on the screen, so what you watch is exactly what it learned.
(function (G) {
  'use strict';
  // sw: it is holding a katana. It is a thirteenth bone with real weight on the end of its right hand, so swinging it pulls on it
  const make = (sw) => {
    // bone: parent, how long, where the next bone starts, its weight, how hard it is to spin. 0 pelvis 1 chest and head, 2 3 4 right leg, 5 6 7 left leg, 8 9 right arm, 10 11 left arm
    const N = sw ? 13 : 12,
      D = N + 2,
      PA = [-1, 0, 0, 2, 3, 0, 5, 6, 1, 8, 1, 10, 9],
      M = 75;
    // where each bone hangs on its parent, in the parent's own frame, and where its weight sits in its own
    const AT = [
      [0, 0],
      [0, 0.12],
      [0, -0.05],
      [0, -0.44],
      [0, -0.43],
      [0, -0.05],
      [0, -0.44],
      [0, -0.43],
      [0, 0.42],
      [0, -0.29],
      [0, 0.42],
      [0, -0.29],
      [0, -0.32],
    ];
    const CM = [
      [0, 0.03],
      [0, 0.3],
      [0, -0.19],
      [0, -0.19],
      [0.05, -0.04],
      [0, -0.19],
      [0, -0.19],
      [0.05, -0.04],
      [0, -0.13],
      [0, -0.15],
      [0, -0.13],
      [0, -0.15],
      [0, -0.27],
    ];
    const MS = [0.14, 0.44, 0.105, 0.045, 0.015, 0.105, 0.045, 0.015, 0.028, 0.022, 0.028, 0.022]
        .map((x) => x * M)
        .concat(1.15),
      IN = [0.1, 1.55, 0.135, 0.055, 0.006, 0.135, 0.055, 0.006, 0.02, 0.022, 0.02, 0.022, 0.075];
    // muscles, one per bone against its parent: strength (Nm), spring, damping, how far it goes
    const TQ = [0, 260, 230, 240, 130, 230, 240, 130, sw ? 150 : 80, sw ? 110 : 60, 80, 60, 60],
      KP = [0, 700, 650, 520, 340, 650, 520, 340, sw ? 260 : 120, sw ? 200 : 90, 120, 90, 150],
      KD = [0, 60, 48, 32, 16, 48, 32, 16, sw ? 15 : 9, sw ? 10 : 6, 9, 6, 5];
    const LO = [0, -0.5, -0.9, -2.5, -0.8, -0.9, -2.5, -0.8, -1.4, 0, -1.4, 0, -3.4],
      HI = [0, 0.35, 2.1, 0, 0.55, 2.1, 0, 0.55, 2.9, 2.5, 2.9, 2.5, 2.2];
    // what can touch the floor: heels, toes, knees, hands, hips, head
    const TOUCH = [
      [4, -0.06, -0.075],
      [4, 0.17, -0.075],
      [7, -0.06, -0.075],
      [7, 0.17, -0.075],
      [2, 0, -0.44],
      [5, 0, -0.44],
      [9, 0, -0.34],
      [11, 0, -0.34],
      [0, 0, -0.1],
      [1, 0, 0.68],
    ].concat(sw ? [[12, 0, -0.84]] : []);
    // path of vectors from the pelvis to every bone's weight: v[i][k] is what bone k adds
    const V = [];
    for (let i = 0; i < N; i++) {
      const v = new Float64Array(N * 2);
      v[i * 2] = CM[i][0];
      v[i * 2 + 1] = CM[i][1];
      for (let k = i; PA[k] >= 0; k = PA[k]) {
        v[PA[k] * 2] = AT[k][0];
        v[PA[k] * 2 + 1] = AT[k][1];
      }
      V.push(v);
    }
    const MV = new Float64Array(N * 2),
      A = new Float64Array(N * N),
      B = new Float64Array(N * N);
    let MT = 0;
    for (let i = 0; i < N; i++) {
      MT += MS[i];
      for (let k = 0; k < N; k++) {
        MV[k * 2] += MS[i] * V[i][k * 2];
        MV[k * 2 + 1] += MS[i] * V[i][k * 2 + 1];
        for (let l = 0; l < N; l++) {
          A[k * N + l] += MS[i] * (V[i][k * 2] * V[i][l * 2] + V[i][k * 2 + 1] * V[i][l * 2 + 1]);
          B[k * N + l] += MS[i] * (V[i][k * 2] * V[i][l * 2 + 1] - V[i][k * 2 + 1] * V[i][l * 2]);
        }
      }
    }
    // chain of [bone, x, y] from the pelvis out to a point on bone b
    const chain = (b, x, y) => {
        const o = [[b, x, y]];
        for (let k = b; PA[k] >= 0; k = PA[k]) o.push([PA[k], AT[k][0], AT[k][1]]);
        return o;
      },
      CH = TOUCH.map((t) => chain(...t)),
      TIP = {
        handR: chain(9, 0, -0.32),
        handL: chain(11, 0, -0.32),
        footR: chain(4, 0.1, -0.075),
        footL: chain(7, 0.1, -0.075),
        heelR: chain(4, -0.05, -0.06),
        heelL: chain(7, -0.05, -0.06),
        head: chain(1, 0, 0.55),
        chest: chain(1, 0.1, 0.34),
        kneeR: chain(2, 0.04, -0.42),
        kneeL: chain(5, 0.04, -0.42),
        elbowR: chain(8, 0, -0.29),
        elbowL: chain(10, 0, -0.29),
        ...(sw ? { blade: chain(12, 0, -0.6), point: chain(12, 0, -0.84), grip: chain(12, 0, 0) } : {}),
      };
    class Body {
      constructor() {
        this.q = new Float64Array(D);
        this.v = new Float64Array(D);
        this.goal = new Float64Array(N);
        this.H = new Float64Array(D * D);
        this.r = new Float64Array(D);
        this.c = new Float64Array(N);
        this.s = new Float64Array(N);
        this.nf = new Float64Array(TOUCH.length);
        this.J = new Float64Array(D * 2);
        this.gx = new Float64Array(TOUCH.length);
        this.work = 0;
        this.str = 1;
      }
      // stand it up in a pose. J is joint angles, bone against parent
      set(J, x = 0, vx = 0) {
        const q = this.q;
        q.fill(0);
        this.v.fill(0);
        this.nf.fill(0);
        q[2] = J[0] || 0;
        for (let i = 1; i < N; i++) q[2 + i] = q[2 + PA[i]] + (J[i] || 0);
        q[0] = x;
        this.trig();
        let lo = 9;
        for (let i = 0; i < 4; i++) lo = Math.min(lo, this.pt(CH[i])[1]);
        q[1] = -lo + 0.001;
        this.v[0] = vx;
        for (let i = 0; i < N; i++) this.goal[i] = J[i] || 0;
        for (let i = 0; i < TOUCH.length; i++) this.gx[i] = NaN;
        this.work = 0;
        this.trig();
      }
      trig() {
        for (let i = 0; i < N; i++) {
          this.c[i] = Math.cos(this.q[2 + i]);
          this.s[i] = Math.sin(this.q[2 + i]);
        }
      }
      pt(ch) {
        let x = this.q[0],
          y = this.q[1];
        for (const [k, a, b] of ch) {
          x += this.c[k] * a - this.s[k] * b;
          y += this.s[k] * a + this.c[k] * b;
        }
        return [x, y];
      }
      vel(ch) {
        let x = this.v[0],
          y = this.v[1];
        for (const [k, a, b] of ch) {
          const w = this.v[2 + k];
          x -= w * (this.s[k] * a + this.c[k] * b);
          y += w * (this.c[k] * a - this.s[k] * b);
        }
        return [x, y];
      }
      joint(i) {
        return PA[i] < 0 ? this.q[2] : this.q[2 + i] - this.q[2 + PA[i]];
      }
      step(h, px = 0, py = 0) {
        const { q, v, H, r, c, s, J } = this;
        this.trig();
        H.fill(0);
        // weights and how they drag on each other
        H[0] = H[D + 1] = MT;
        r[0] = px * h;
        r[1] = (-9.81 * MT + py) * h;
        let rx = 0,
          ry = 0;
        for (let k = 0; k < N; k++) {
          const a = MV[k * 2],
            b = MV[k * 2 + 1],
            w = v[2 + k],
            x = c[k] * a - s[k] * b,
            y = s[k] * a + c[k] * b;
          H[2 + k] = H[(2 + k) * D] = -y;
          H[D + 2 + k] = H[(2 + k) * D + 1] = x;
          rx += x * w * w;
          ry += y * w * w;
          r[2 + k] = -9.81 * x * h;
        }
        r[0] += rx * h;
        r[1] += ry * h;
        for (let k = 0; k < N; k++) {
          let t = 0;
          for (let l = 0; l < N; l++) {
            const cd = c[l] * c[k] + s[l] * s[k],
              sd = s[l] * c[k] - c[l] * s[k],
              a = A[k * N + l],
              b = B[k * N + l];
            H[(2 + k) * D + 2 + l] = cd * a - sd * b;
            if (l !== k) {
              const w = v[2 + l];
              t += (sd * a + cd * b) * w * w;
            }
          }
          H[(2 + k) * D + 2 + k] += IN[k] + 0.01;
          r[2 + k] += t * h;
        }
        // momentum it already has
        for (let i = 0; i < D; i++) {
          let t = 0;
          for (let j = 0; j < D; j++) t += H[i * D + j] * v[j];
          r[i] += t;
        }
        // muscles. Stiff ones are solved together with the motion so they can not blow up
        for (let i = 1; i < N; i++) {
          const p = PA[i],
            th = q[2 + i] - q[2 + p],
            w = v[2 + i] - v[2 + p];
          let kp = KP[i] * this.str,
            kd = KD[i],
            go = this.goal[i];
          const lo = LO[i],
            hi = HI[i];
          go = go < lo ? lo : go > hi ? hi : go;
          const mx = TQ[i] * this.str;
          let t = kp * (go - th) - kd * w;
          this.work += Math.abs(t > mx ? mx : t < -mx ? -mx : t) * Math.abs(w) * h;
          const a = 2 + i,
            b = 2 + p;
          if (t > mx || t < -mx) {
            t = t > mx ? mx : -mx;
            r[a] += t * h;
            r[b] -= t * h;
            kp = 0;
            kd = 1.5;
            r[a] -= 0;
          } else {
            const f = kp * (go - th) * h;
            r[a] += f;
            r[b] -= f;
          }
          const over = th < lo ? lo - th : th > hi ? hi - th : 0;
          if (over) {
            const f = 1800 * over * h;
            r[a] += f;
            r[b] -= f;
            kd += 25 + 1800 * h;
          }
          const m = (kd + kp * h) * h;
          H[a * D + a] += m;
          H[b * D + b] += m;
          H[a * D + b] -= m;
          H[b * D + a] -= m;
        }
        // the floor. It holds, and it only slides when it pushes sideways harder than its weight allows
        for (let i = 0; i < TOUCH.length; i++) {
          const ch = CH[i],
            P = this.pt(ch);
          if (P[1] > 0) {
            this.nf[i] = 0;
            this.gx[i] = NaN;
            continue;
          }
          const W = this.vel(ch),
            K = 52000,
            Cn = 900;
          J.fill(0);
          J[0] = 1;
          J[D + 1] = 1;
          for (const [k, a, b] of ch) {
            J[2 + k] = -(s[k] * a + c[k] * b);
            J[D + 2 + k] = c[k] * a - s[k] * b;
          }
          const pen = -P[1],
            un = W[1] > 0.0 && pen * K < Cn * W[1],
            cn = un ? 0 : Cn;
          if (this.gx[i] !== this.gx[i]) this.gx[i] = P[0];
          const N0 = Math.max(0, K * pen - cn * W[1]);
          this.nf[i] = N0;
          const mn = (cn + K * h) * h,
            fn = K * pen * h;
          let Kt = 30000,
            Ct = 700,
            ax = this.gx[i] - P[0],
            ft = Kt * ax - Ct * W[0];
          const lim = 0.95 * N0;
          let mt, ff;
          if (Math.abs(ft) > lim) {
            const sg = ft > 0 ? 1 : -1;
            this.gx[i] = P[0] + sg * Math.min(Math.abs(ax), lim / Kt);
            mt = Math.min(700, lim / (Math.abs(W[0]) + 0.02)) * h * 0.5;
            ff = sg * lim * h + mt * W[0];
          } else {
            mt = (Ct + Kt * h) * h;
            ff = Kt * ax * h;
          }
          const I = [0, 1];
          for (const [k] of ch) I.push(2 + k);
          for (const a of I) {
            const n = J[D + a],
              t = J[a];
            r[a] += n * fn + t * ff;
            for (const b of I) H[a * D + b] += mn * n * J[D + b] + mt * t * J[b];
          }
        }
        // whatever is pushing on it from outside: a fist, a boot, its own will to get up
        if (this.ext)
          for (const e of this.ext) {
            if (e.tq) r[2 + (e.bone || 0)] += e.tq * h;
            if (e.ch) {
              r[0] += e.fx * h;
              r[1] += e.fy * h;
              for (const [k, a, b] of e.ch)
                r[2 + k] += (-e.fx * (s[k] * a + c[k] * b) + e.fy * (c[k] * a - s[k] * b)) * h;
            }
          }
        // solve
        for (let j = 0; j < D; j++) {
          let d = H[j * D + j];
          for (let k = 0; k < j; k++) d -= H[j * D + k] * H[j * D + k];
          d = Math.sqrt(d > 1e-9 ? d : 1e-9);
          H[j * D + j] = d;
          for (let i = j + 1; i < D; i++) {
            let t = H[i * D + j];
            for (let k = 0; k < j; k++) t -= H[i * D + k] * H[j * D + k];
            H[i * D + j] = t / d;
          }
        }
        for (let i = 0; i < D; i++) {
          let t = r[i];
          for (let k = 0; k < i; k++) t -= H[i * D + k] * r[k];
          r[i] = t / H[i * D + i];
        }
        for (let i = D - 1; i >= 0; i--) {
          let t = r[i];
          for (let k = i + 1; k < D; k++) t -= H[k * D + i] * r[k];
          r[i] = t / H[i * D + i];
        }
        for (let i = 0; i < D; i++) {
          let w = r[i];
          if (i > 1) w = w > 40 ? 40 : w < -40 ? -40 : w;
          v[i] = w;
          q[i] += w * h;
        }
      }
      // the whole skeleton as points, for drawing
      bones() {
        this.trig();
        const o = [],
          P = [];
        for (let i = 0; i < N; i++) {
          const p =
            PA[i] < 0
              ? [this.q[0], this.q[1]]
              : (() => {
                  const b = P[PA[i]],
                    k = PA[i];
                  return [
                    b[0] + this.c[k] * AT[i][0] - this.s[k] * AT[i][1],
                    b[1] + this.s[k] * AT[i][0] + this.c[k] * AT[i][1],
                  ];
                })();
          P.push(p);
        }
        return P;
      }
      tip(k) {
        this.trig();
        return this.pt(TIP[k]);
      }
      tipv(k) {
        return this.vel(TIP[k]);
      }
    }
    return { Body, N, D, PA, AT, LO, HI, TIP, CH, MT, MS, CM, chain };
  };
  G.GymBody = { ...make(false), Blade: make(true) };
  if (typeof module !== 'undefined') module.exports = G.GymBody;
})(globalThis);
