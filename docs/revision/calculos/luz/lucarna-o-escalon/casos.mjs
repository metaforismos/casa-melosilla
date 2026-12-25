export const una = (x, w = 0.6, y0 = 3.37, y1 = 4.27) => [x - w / 2, x + w / 2, y0, y1];
export const PISO = [0, 0, 1];
export const zonas = (N = 60000) => ({ prom: [[4.3, 10.7, 3.3, 4.34, 0.02], PISO, N], fondo: [[4.3, 5.8, 3.3, 4.34, 0.02], PISO, N / 2], medio: [[6.6, 8.4, 3.3, 4.34, 0.02], PISO, N / 2], entrada: [[9.2, 10.7, 3.3, 4.34, 0.02], PISO, N / 2],
  o1: [[4.6, 10.4, 3.5, 4.1, 1.5], [1, 0, 0], N / 4], o2: [[4.6, 10.4, 3.5, 4.1, 1.5], [-1, 0, 0], N / 4], o3: [[4.6, 10.4, 3.5, 4.1, 1.5], [0, 1, 0], N / 4], o4: [[4.6, 10.4, 3.5, 4.1, 1.5], [0, -1, 0], N / 4] });
export const T1 = { piso: 1 };
export const op = { hoy: ['v52', {}], A: ['v53p', {}], B: ['v52', { luc: [una(5.6), una(8.4)] }], 'B, 5,9 y 9,2': ['v52', { luc: [una(5.9), una(9.2)] }], 'Una lucarna, 5,6': ['v52', { luc: [una(5.6)] }], 'Una lucarna, 6,6': ['v52', { luc: [una(6.6)] }], 'B con cielo hasta el techo': ['v52', { luc: [una(5.6), una(8.4)], pasInc: 1 }], 'A con vidrio tapado': ['v53p', { tapar: 1 }] };
export const pc = (r) => (r.v * 100).toFixed(2).padStart(5) + '±' + (r.e * 100).toFixed(2);
