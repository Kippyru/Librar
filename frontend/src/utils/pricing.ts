// Cálculos de precio. Convención usada en TODA la app:
//   - Costo y precio neto = SIN impuestos (como ya lo guarda tu backend)
//   - Margen = markup sobre el costo:  neto = costo * (1 + margen/100)
//   - Final al público = neto * (1 + suma de tasas / 100)

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// Si queda a <= 1,5 centavos de un entero lo "pega" ($1499,99 -> $1500).
// Evita el drift de centavos al ir y venir entre neto y final.
export const snap = (n: number) =>
    Math.abs(n - Math.round(n)) <= 0.015 ? Math.round(n) : round2(n);

export const netFromCost = (cost: number, marginPct: number) =>
    round2(cost * (1 + marginPct / 100));

export const marginFromNet = (cost: number, net: number) =>
    cost > 0 ? round2((net / cost - 1) * 100) : 0;

export const finalFromNet = (net: number, taxPct: number) =>
    snap(net * (1 + taxPct / 100));

export const netFromFinal = (final: number, taxPct: number) =>
    round2(final / (1 + taxPct / 100));

export const roundUpTo = (value: number, step: number) =>
    step > 0 ? Math.ceil(value / step) * step : value;

export const roundToStep = (value: number, step: number) =>
    step > 0 ? Math.round(value / step) * step : round2(value);

export const money = (n: number) =>
    n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });