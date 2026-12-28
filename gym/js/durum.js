// Ekranların paylaştığı durum
export const S = {
  // Kalıcı veri (depo.js yükler ve kaydeder)
  veri: { weights: {}, custom_program: null, saved_programs: [], session_state: {} },
  gecmis: [], // [{ id, created_at, workout_data }], en yeni başta
  surum: 0, // geçmiş her değiştiğinde artar; hesaplar buna göre önbelleklenir

  // Gezinti: 0 ana, 1 listeler, 2 geçmiş, 3 oluştur, 4 paylaşım, 5 ölçümler, 6 ayarlar, 7 koç
  currentDay: 0, currentSubDay: 0, selectedProgramId: null, pageIntervals: [],
  historySubTab: 'list', selectedChartExercise: null, selectedChartMetric: 'weight',
  selectedBodyMetricKey: 'weight', selectedMuscleBreakdown: null, selectedAnalysisMode: 'volume',
  builderSearchQuery: '', builderShowCustomForm: false, builderOpenPicker: {},

  // Odaklı antrenman
  wmActiveIndex: 0, wmState: [], wmGlobalTimerInterval: null, wmGlobalStartTime: 0,
  wmCurrentDayObj: null, wmSessionNote: '', wakeLockSentinel: null
};
// Ayarlar, set kayıtları, ölçümler, takvim gibi küçük verilerin durduğu yer
export const oturum = () => S.veri.session_state;
