// Score = 100 * (wT(1-T/Tmax) + wE(1-E/Emax) + wR(1-R) + wC*C + wU*U + wK(1-K));  Adjusted = Score - lambda*(1-conf)*100
export const PRESETS = {
  fastest: { label: 'Fastest', w: { T: .40, E: .15, R: .15, C: .10, U: .10, K: .10 } },
  effort: { label: 'Least effort', w: { T: .15, E: .40, R: .15, C: .10, U: .10, K: .10 } },
  reach: { label: 'Broadest reach', w: { T: .10, E: .10, R: .15, C: .20, U: .40, K: .05 } },
  risk: { label: 'Lowest risk', w: { T: .10, E: .10, R: .40, C: .15, U: .15, K: .10 } },
};
export const LAMBDA = 0.3;
export function scoreAll(options, w) {
  const Tmax = Math.max(1, ...options.map(o => o.T)), Emax = Math.max(1, ...options.map(o => o.E));
  return options.map(o => {
    const base = 100 * (w.T * (1 - o.T / Tmax) + w.E * (1 - o.E / Emax) + w.R * (1 - o.R) + w.C * o.C + w.U * o.U + w.K * (1 - o.K));
    const adj = base - LAMBDA * (1 - o.conf) * 100;
    return { ...o, base: Math.round(base * 10) / 10, adj: Math.round(adj * 10) / 10 };
  }).sort((a, b) => b.adj - a.adj);
}
