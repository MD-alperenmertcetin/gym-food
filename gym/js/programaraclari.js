// Adaptif program, hareket kütüphanesi, program sürümleri
import { kaydet, kaydetSonra } from './depo.js';
import { S, oturum } from './durum.js';
import { renderView } from './gezinti.js';
import { EXERCISE_DB, MUSCLE_LABELS } from './hareket-verisi.js';
import { getMergedExerciseDB } from './hareketler.js';
import { cpUid, escapeHtml, openImageModal, showAppToast, showConfirmModal } from './ortak.js';

const PATTERNS = [
  { key: 'horizontal_push', label: 'Yatay itiş', re: /bench press|chest press|push-up|dip|fly|pec deck|crossover|floor press|svend press|hex press/i },
  { key: 'vertical_push', label: 'Dikey itiş', re: /overhead press|shoulder press|arnold press|push press|pike push-up|handstand push-up|bradford press/i },
  { key: 'horizontal_pull', label: 'Yatay çekiş', re: /row|face pull|rear delt cable|reverse pec deck/i },
  { key: 'vertical_pull', label: 'Dikey çekiş', re: /pull-up|chin-up|lat pulldown|straight-arm lat/i },
  { key: 'squat', label: 'Squat / diz dominant', re: /squat|leg press|lunge|step-up|leg extension|sissy squat|belt squat|v-squat/i },
  { key: 'hinge', label: 'Hinge / kalça dominant', re: /deadlift|romanian|\brdl\b|good morning|back extension|hyperextension|hip thrust|glute bridge|pull-through|kettlebell swing|reverse hyper/i },
  { key: 'core', label: 'Core', re: /crunch|plank|leg raise|knee raise|sit-up|ab wheel|dead bug|woodchopper|pallof|russian twist|v-up|toes-to-bar|dragon flag/i },
  { key: 'calf', label: 'Baldır / tibialis', re: /calf raise|tibialis|jump rope calf/i },
  { key: 'carry', label: 'Taşıma / kavrama', re: /farmer.?s walk|plate pinch|towel pull-up hold/i }
];

function classifyPattern(name) {
  const value = String(name || '');
  return PATTERNS.find(item => item.re.test(value))?.key || 'other';
}

function patternMeta(key) {
  return PATTERNS.find(item => item.key === key) || { label: 'Diğer / sınıflandırılmamış' };
}

function getProgram(id) {
  return S.veri.saved_programs.find(p => String(p.id) === String(id));
}

function getVersionStore() {
  oturum().__meta_program_versions ||= {};
  return oturum().__meta_program_versions;
}

function snapshotProgram(program, label) {
  if (!program) return false;
  const store = getVersionStore();
  store[program.id] ||= [];
  const list = store[program.id];
  list.unshift({
    id: cpUid(),
    label: String(label || '').trim() || `Sürüm ${list.length + 1}`,
    createdAt: new Date().toISOString(),
    program: JSON.parse(JSON.stringify(program))
  });
  store[program.id] = list.slice(0, 15);
  kaydetSonra();
  return true;
}

export function renderVersionManager(container) {
  const programs = S.veri.saved_programs;
  const card = document.createElement('section');
  card.className = 'feature-card trak-extra-card';
  card.id = 'trak-version-manager';
  card.innerHTML = `
    <h3>Program sürümleme ve geri alma</h3>
    <div class="trak-v2-muted">Programının mevcut hâlini bir sürüm olarak sakla. Geri yükleme öncesinde mevcut hâl de otomatik yedeklenir. Son 15 sürüm tutulur.</div>
    ${programs.length ? `
      <div class="trak-v2-form-grid">
        <label class="trak-v2-field">Program<select class="trak-v2-input" id="tf-version-program">${programs.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('')}</select></label>
        <label class="trak-v2-field">Sürüm notu<input class="trak-v2-input" id="tf-version-label" maxlength="70" placeholder="Örn. 4 haftalık güncelleme"></label>
      </div>
      <div class="trak-v2-actions"><button class="feature-action" id="tf-version-save">Mevcut sürümü kaydet</button></div>
      <div class="trak-v2-form-grid"><label class="trak-v2-field" style="grid-column:1/-1">Geri yüklenecek sürüm<select class="trak-v2-input" id="tf-version-select"></select></label></div>
      <div class="trak-v2-actions"><button class="feature-action" id="tf-version-restore">Seçili sürümü geri yükle</button></div>
      <div class="trak-v2-muted" id="tf-version-info" style="margin-top:7px"></div>
    ` : '<div class="hist-empty">Sürümlemek için önce bir program kaydet.</div>'}
  `;
  if (programs.length) {
    const programSelect = card.querySelector('#tf-version-program');
    const versionSelect = card.querySelector('#tf-version-select');
    const info = card.querySelector('#tf-version-info');
    const refresh = () => {
      const current = getProgram(programSelect.value);
      const versions = getVersionStore()[programSelect.value] || [];
      versionSelect.innerHTML = versions.length ? versions.map(v => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.label)} · ${new Date(v.createdAt).toLocaleString('tr-TR')}</option>`).join('') : '<option value="">Henüz sürüm yok</option>';
      info.textContent = `${current?.days?.length || 0} program günü · ${versions.length} kayıtlı sürüm`;
    };
    programSelect.onchange = refresh;
    refresh();
    card.querySelector('#tf-version-save').onclick = () => {
      const program = getProgram(programSelect.value);
      if (!program) return;
      snapshotProgram(program, card.querySelector('#tf-version-label').value);
      card.querySelector('#tf-version-label').value = '';
      refresh();
      showAppToast('Program sürümü kaydedildi.');
    };
    card.querySelector('#tf-version-restore').onclick = () => {
      const program = getProgram(programSelect.value);
      const version = (getVersionStore()[programSelect.value] || []).find(v => v.id === versionSelect.value);
      if (!program || !version) return showAppToast('Geri yüklenecek sürüm bulunamadı.');
      {
        showConfirmModal(`“${version.label}” sürümü geri yüklensin mi? Mevcut program önce otomatik olarak ayrıca saklanacak.`, async () => {
          snapshotProgram(program, 'Geri alma öncesi otomatik yedek');
          const restored = JSON.parse(JSON.stringify(version.program));
          restored.id = program.id;
          const index = S.veri.saved_programs.findIndex(p => String(p.id) === String(program.id));
          if (index < 0) return;
          S.veri.saved_programs[index] = restored;
          await kaydet();
          S.selectedProgramId = restored.id;
          S.currentDay = 1;
          S.currentSubDay = 0;
          renderView();
          showAppToast('Program sürümü geri yüklendi.');
        }, 'Program Sürümünü Geri Yükle');
      }
    };
  }
  container.appendChild(card);
}

function exerciseGuidance(name, muscleKey) {
  const pattern = classifyPattern(name);
  const templates = {
    horizontal_push: ['Kürek kemiklerini kontrollü ve sabit tut; ayakların zemine dengeli bassın.', 'Ağırlığı kontrollü indir; dirsek ve bilek hizasını koruyarak itişi tamamla.', 'Omuz ön yüzünde ağrı veya kontrol kaybı olursa hareket açıklığını ve yükü yeniden değerlendir.'],
    vertical_push: ['Gövdeyi sıkı tut; belden aşırı ekstansiyona kaçma.', 'Ağırlığı başın üzerinde dengeli bir hatta it; kontrollü şekilde başlangıca dön.', 'Ağrıya rağmen hareket açıklığını zorlamaktan kaçın.'],
    horizontal_pull: ['Gövde pozisyonunu sabitle; hareketi belden savurarak başlatma.', 'Dirsekleri kontrollü geriye çek; kürek kemiklerinin doğal hareketine izin ver.', 'Dönüş fazını kontrollü yap.'],
    vertical_pull: ['Omuzları kulaklardan uzak tut; çekişi kontrollü başlat.', 'Dirsekleri aşağı/geriye yönlendir; boynu öne uzatma.', 'Salınım ve momentumla tekrar tamamlamamaya çalış.'],
    squat: ['Ayak tabanını dengeli bas; dizleri ayak yönüyle uyumlu izle.', 'Gövde ve pelvis kontrolünü koruyarak kişisel hareket açıklığında in.', 'Topukların kalkması veya ağrı oluşması hâlinde tekniği ve yükü gözden geçir.'],
    hinge: ['Hareketi kalçayı geriye göndererek başlat; omurgayı kontrollü ve nötr tut.', 'Ağırlığı vücuda yakın taşı; hareket açıklığını hamstring/kalça esnekliğine göre ayarla.', 'Belden yuvarlanarak daha derine inmeye çalışma.'],
    core: ['Kaburgaları ve pelvisi kontrollü hizala; nefesi tutmadan gövde stabilitesini koru.', 'Tekrarı momentumla değil, kontrollü gövde hareketiyle yap.', 'Belde rahatsızlık hissedersen hareket varyasyonunu kolaylaştır.'],
    calf: ['Tam ama ağrısız hareket açıklığını kullan; alt pozisyonda kontrollü esne.', 'Yukarıda kısa süre kasılmayı koru; sekme yapma.', 'Diz pozisyonuna göre hedeflenen baldır kası değişebilir.'],
    carry: ['Omuzları dengeli ve gövdeyi dik tut.', 'Kontrollü adımlarla ilerle; kavrama ve gövde pozisyonunu koru.', 'Yükü güvenli biçimde bırakmak için yeterli alan kullan.'],
    other: ['Hareketin başlangıç ve bitiş pozisyonlarını sabitle.', 'Kontrollü tempo ve ağrısız hareket açıklığı kullan.', 'Tekniği koruyabildiğin yükle çalış; keskin ağrı varsa hareketi durdur.']
  };
  return { pattern: patternMeta(pattern).label, muscle: (MUSCLE_LABELS[muscleKey]) || 'Veritabanında tanımlı değil', cues: templates[pattern] || templates.other };
}

export function renderExerciseLibrary(container) {
  const db = getMergedExerciseDB();
  const card = document.createElement('section');
  card.className = 'feature-card trak-extra-card';
  card.id = 'trak-exercise-library';
  card.innerHTML = `
    <h3>Egzersiz kütüphanesi ve teknik notlar</h3>
    <div class="trak-v2-muted">Mevcut hareket veritabanından arama yap. Teknik notlar genel eğitim ipuçlarıdır; hareketin kişisel anatomiye uygunluğunun veya birebir form değerlendirmesinin yerine geçmez.</div>
    <div class="trak-v2-form-grid"><label class="trak-v2-field">Hareket ara<input class="trak-v2-input" id="tf-ex-search" placeholder="Bench press, squat, row..."></label><label class="trak-v2-field">Kas grubu<select class="trak-v2-input" id="tf-ex-muscle"><option value="">Tüm kas grupları</option>${Object.entries(MUSCLE_LABELS || {}).map(([k,v]) => `<option value="${escapeHtml(k)}">${escapeHtml(v)}</option>`).join('')}</select></label></div>
    <div id="tf-ex-results" style="margin-top:9px"></div>
  `;
  const search = card.querySelector('#tf-ex-search');
  const muscle = card.querySelector('#tf-ex-muscle');
  const results = card.querySelector('#tf-ex-results');
  const render = () => {
    const q = search.value.trim().toLocaleLowerCase('tr-TR');
    const mk = muscle.value;
    const entries = Object.entries(db).flatMap(([key, values]) => values.map(ex => ({...ex, muscleKey:key})))
      .filter(ex => (!mk || ex.muscleKey === mk) && (!q || ex.name.toLocaleLowerCase('tr-TR').includes(q) || (MUSCLE_LABELS[ex.muscleKey] || '').toLocaleLowerCase('tr-TR').includes(q)))
      .slice(0, 35);
    results.innerHTML = entries.length ? entries.map(ex => {
      const info = exerciseGuidance(ex.name, ex.muscleKey);
      return `<details class="trak-v2-exercise"><summary><span><b>${escapeHtml(ex.name)}</b><small>${escapeHtml(info.muscle)} · ${escapeHtml(info.pattern)}</small></span><span class="trak-v2-badge">${escapeHtml(ex.reps || '—')}</span></summary><div class="trak-v2-exercise-body"><b>Teknik hatırlatıcılar</b><ol>${info.cues.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ol><div class="trak-v2-muted">Tür: ${escapeHtml(ex.type || 'Belirtilmemiş')} · İkincil kaslar: ${escapeHtml((ex.secondaryMuscles || []).map(k => MUSCLE_LABELS[k] || k).join(', ') || 'Belirtilmemiş')}</div><button class="feature-action tf-open-image" data-name="${escapeHtml(ex.name)}" style="margin-top:7px">Hareket görsellerini ara</button></div></details>`;
    }).join('') : '<div class="hist-empty">Bu aramayla eşleşen hareket bulunamadı.</div>';
    results.querySelectorAll('.tf-open-image').forEach(button => button.onclick = () => {
      openImageModal(button.dataset.name);
    });
  };
  search.oninput = render;
  muscle.onchange = render;
  render();
  container.appendChild(card);
}

function candidatesForMuscle(muscleKey, equipment) {
  const pool = (EXERCISE_DB[muscleKey] || []).slice();
  if (equipment === 'gym') return pool;
  if (equipment === 'dumbbell') return pool.filter(ex => /dumbbell|bodyweight|push-up|lunge|glute bridge|pike|plank|pull-up|chin-up|step-up|dead bug|reverse crunch/i.test(ex.name));
  return pool.filter(ex => /bodyweight|push-up|pull-up|chin-up|pike|plank|lunge|glute bridge|frog pump|clamshell|dead bug|reverse crunch|sit-up|bicycle crunch|single-leg calf raise|inverted row/i.test(ex.name));
}

function splitForDays(days) {
  if (days <= 3) return Array.from({length:days}, (_,i) => ({name:`Full Body ${String.fromCharCode(65+i)}`, muscles: i === 0 ? ['gogus','sirt','quad','kalca','karin'] : i === 1 ? ['omuz','sirt','hamstring','gogus','baldir'] : ['gogus','sirt','quad','hamstring','karin']}));
  if (days === 4) return [
    {name:'Upper A',muscles:['gogus','sirt','omuz','biceps','triceps']},
    {name:'Lower A',muscles:['quad','hamstring','kalca','baldir','karin']},
    {name:'Upper B',muscles:['sirt','gogus','omuz','biceps','triceps']},
    {name:'Lower B',muscles:['hamstring','kalca','quad','baldir','karin']}
  ];
  if (days === 5) return [
    {name:'Push',muscles:['gogus','omuz','triceps']},
    {name:'Pull',muscles:['sirt','biceps','onkol']},
    {name:'Legs A',muscles:['quad','hamstring','kalca','baldir','karin']},
    {name:'Upper',muscles:['gogus','sirt','omuz','biceps']},
    {name:'Legs B',muscles:['hamstring','kalca','quad','baldir','karin']}
  ];
  return [
    {name:'Push A',muscles:['gogus','omuz','triceps']},{name:'Pull A',muscles:['sirt','biceps','onkol']},{name:'Legs A',muscles:['quad','hamstring','kalca','baldir','karin']},
    {name:'Push B',muscles:['gogus','omuz','triceps']},{name:'Pull B',muscles:['sirt','biceps','onkol']},{name:'Legs B',muscles:['hamstring','kalca','quad','baldir','karin']}
  ];
}

function buildAdaptiveProgram({name, days, goal, equipment, focus}) {
  const split = splitForDays(days);
  const usedByMuscle = {};
  const program = { id: cpUid(), name, createdAt: new Date().toISOString(), generator: 'Trak Adaptive Builder', days: [] };
  split.forEach(day => {
    const exercises = [];
    const keys = day.muscles.slice();
    if (focus && !keys.includes(focus)) keys.splice(Math.min(1, keys.length), 0, focus);
    keys.forEach(muscleKey => {
      const pool = candidatesForMuscle(muscleKey, equipment);
      if (!pool.length) return;
      usedByMuscle[muscleKey] ||= 0;
      const candidateIndex = usedByMuscle[muscleKey] % pool.length;
      const ex = pool[candidateIndex];
      usedByMuscle[muscleKey]++;
      const compound = ex.type === 'compound';
      const sets = goal === 'strength' && compound ? 4 : (goal === 'general' ? 2 : 3);
      const reps = goal === 'strength' ? (compound ? '4-6' : '8-10') : goal === 'general' ? '10-15' : (compound ? '6-12' : '10-15');
      const rest = goal === 'strength' && compound ? '180 sn' : compound ? '120 sn' : '75 sn';
      exercises.push({
        id: cpUid(), name: ex.name, muscleKey, sets, reps,
        sr: `${sets}x${reps}`, rest, start: 0, superset: false,
        secondaryMuscles: ex.secondaryMuscles || []
      });
    });
    // Avoid a very short session when an equipment filter has removed several choices.
    if (exercises.length < 3) {
      for (const key of ['karin','baldir','kalca','omuz']) {
        if (exercises.length >= 4) break;
        if (keys.includes(key)) continue;
        const alt = candidatesForMuscle(key, equipment)[0];
        if (alt && !exercises.some(item => item.name === alt.name)) {
          exercises.push({ id:cpUid(), name:alt.name, muscleKey:key, sets:2, reps:'10-15', sr:'2x10-15', rest:'60 sn', start:0, superset:false, secondaryMuscles:alt.secondaryMuscles||[] });
        }
      }
    }
    program.days.push({id:cpUid(),name:day.name,title:day.name,shortLabel:day.name,note:'Trak Adaptive Builder tarafından oluşturulan başlangıç taslağı.',exercises});
  });
  return program;
}

export function renderAdaptiveBuilder(container) {
  const card = document.createElement('section');
  card.className = 'feature-card trak-extra-card';
  card.id = 'trak-adaptive-builder';
  card.innerHTML = `
    <h3>Adaptif program oluşturucu</h3>
    <div class="trak-v2-muted">Hedef, antrenman günü ve ekipmana göre düzenlenebilir bir başlangıç programı üretir. Bu bir taslaktır; hacim ve egzersiz seçimini kişisel kapasiteye göre kontrol et.</div>
    <div class="trak-v2-form-grid">
      <label class="trak-v2-field">Program adı<input class="trak-v2-input" id="tf-ad-name" value="Yeni Adaptif Program" maxlength="55"></label>
      <label class="trak-v2-field">Haftalık gün<select class="trak-v2-input" id="tf-ad-days">${[2,3,4,5,6].map(n=>`<option value="${n}" ${n===4?'selected':''}>${n} gün</option>`).join('')}</select></label>
      <label class="trak-v2-field">Hedef<select class="trak-v2-input" id="tf-ad-goal"><option value="hypertrophy">Kas gelişimi</option><option value="strength">Güç</option><option value="general">Genel kondisyon</option></select></label>
      <label class="trak-v2-field">Ekipman<select class="trak-v2-input" id="tf-ad-equipment"><option value="gym">Tam donanımlı salon</option><option value="dumbbell">Dambıl / ev</option><option value="bodyweight">Vücut ağırlığı</option></select></label>
      <label class="trak-v2-field" style="grid-column:1/-1">Öncelikli kas grubu<select class="trak-v2-input" id="tf-ad-focus"><option value="">Dengeli dağılım</option>${Object.entries(MUSCLE_LABELS || {}).map(([k,v])=>`<option value="${escapeHtml(k)}">${escapeHtml(v)}</option>`).join('')}</select></label>
    </div>
    <div class="trak-v2-actions"><button class="feature-action" id="tf-ad-generate">Program taslağı oluştur ve listeme ekle</button></div>
    <div class="trak-v2-muted" id="tf-ad-preview" style="margin-top:8px">Program oluşturulduğunda gün ve egzersiz sayısı burada gösterilir.</div>
  `;
  card.querySelector('#tf-ad-generate').onclick = async () => {
    const name = card.querySelector('#tf-ad-name').value.trim() || 'Adaptif Program';
    const program = buildAdaptiveProgram({
      name,
      days: Number(card.querySelector('#tf-ad-days').value),
      goal: card.querySelector('#tf-ad-goal').value,
      equipment: card.querySelector('#tf-ad-equipment').value,
      focus: card.querySelector('#tf-ad-focus').value
    });
    if (!program.days.some(day => day.exercises.length)) return showAppToast('Bu ekipman seçimiyle program üretilemedi.');
        S.veri.saved_programs.push(program);
    {
      const result = await kaydet();
      if (result && result.ok === false && !result.offline) return showAppToast('Program yerel önbelleğe alındı ancak buluta kaydedilemedi.');
    }
    card.querySelector('#tf-ad-preview').textContent = `${program.name}: ${program.days.length} gün, ${program.days.reduce((sum,d)=>sum+d.exercises.length,0)} hareket. Program listene eklendi.`;
    showAppToast('Adaptif program oluşturuldu. Egzersizleri ve setleri kontrol et.');
    S.currentDay = 1;
    S.selectedProgramId = program.id;
    renderView();
  };
  container.appendChild(card);
}
