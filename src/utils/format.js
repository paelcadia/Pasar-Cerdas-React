/**
 * Format angka menjadi string mata uang Rupiah (contoh: Rp 150.000).
 */
export function formatRupiah(amount) {
  const numeric = Number(amount) || 0;
  return 'Rp ' + numeric.toLocaleString('id-ID');
}

/**
 * Format angka menjadi ringkasan jutaan untuk kartu metrik (contoh: Rp 12.5 Juta).
 */
export function formatJuta(amount) {
  const juta = (Number(amount) || 0) / 1_000_000;
  const formatted = Number.isInteger(juta) ? juta.toString() : juta.toFixed(2).replace(/\.?0+$/, '');
  return `Rp ${formatted} Juta`;
}
