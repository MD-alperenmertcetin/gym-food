// Geçmişi tablo olarak indirir
import { S } from './durum.js';
import { downloadBlob, showAppToast } from './ortak.js';

export function exportHistoryCSV() {
  const rows = [['Tarih', 'Antrenman', 'Süre', 'Hareket', 'Set', 'Ağırlık (kg)', 'Ort. Tekrar', 'Tahmini 1RM', 'Hacim (kg)', 'RPE', 'RIR', 'Not']];
  S.gecmis.forEach(r => {
    const e = r.workout_data;
    if (!e || !Array.isArray(e.exercises)) return;
    const dStr = new Date(r.created_at).toLocaleString('tr-TR');
    e.exercises.forEach(ex => {
      rows.push([
        dStr, e.dayLabel || '', e.duration || '', ex.name || '',
        `${ex.sets || 0}/${ex.setsTotal || 0}`, ex.weight || 0, ex.repsAvg || '', ex.est1RM || '', ex.volume || '', ex.rpe || '', ex.rir ?? '', ex.note || ''
      ]);
    });
  });
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadBlob('\uFEFF' + csv, `trak-fitness-gecmis-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
  showAppToast('CSV dosyası indirildi ✓');
}
