// Aktivite, hareket ailesi ve koç içgörüleri
import { kaydetSonra } from './depo.js';
import { oturum } from './durum.js';
import { kasBilgisi } from './hareketler.js';
import { GUN_MS, calismaSeti, exList, gecmisListesi, sayiYaz } from './istatistik.js';
import { escapeHtml, getLocalDateKey, normalizeExerciseName, showAppToast } from './ortak.js';
import { gunZamani } from '../../ortak/kopru.js';

const AILELER = [
  { key: 'knee', label: 'Diz baskın / squat', desc: 'Squat, lunge, split squat, step-up ve diz ekstansiyonu ağırlıklı hareketler.', re: /squat|leg press|hack press|lunge|split squat|bulgarian|step.?up|sissy|leg extension|wall sit|pistol squat|pendulum squat|belt squat|v.?squat/i },
  { key: 'hip', label: 'Kalça baskın / hinge', desc: 'Deadlift, kalça menteşesi, hip thrust ve kalça ekstansiyonu ağırlıklı hareketler.', re: /deadlift|romanian|\brdl\b|stiff.?leg|good morning|hip hinge|back extension|hyperextension|hip thrust|glute bridge|pull.?through|kettlebell swing|reverse hyper|cable pull through/i },
  { key: 'push', label: 'Üst gövde itiş', desc: 'Göğüs, omuz ve triceps odaklı yatay/dikey itişler tek ailede gruplanır.', re: /bench press|chest press|push.?up|pushup|dip\b|overhead press|shoulder press|arnold press|military press|push press|pike push|handstand push|floor press|landmine press|machine press|incline press|decline press|svend press|hex press/i },
  { key: 'pull', label: 'Üst gövde çekiş', desc: 'Row, pulldown, pull-up ve skapular çekiş varyasyonları tek ailede gruplanır.', re: /\brow\b|rowing|pull.?up|chin.?up|lat pulldown|pulldown|face pull|inverted row|seal row|meadows row|t.?bar row|straight.?arm pull|rear delt row/i },
  { key: 'trunk', label: 'Gövde kontrolü', desc: 'Anti-ekstansiyon, anti-rotasyon, anti-lateral fleksiyon, fleksiyon ve rotasyon çalışmaları.', re: /plank|pallof|dead bug|bird dog|ab wheel|roll.?out|crunch|sit.?up|leg raise|knee raise|russian twist|wood.?chop|woodchopper|v.?up|toes.?to.?bar|dragon flag|hollow hold|side bend|side plank|copenhagen|stir the pot|anti.?rotation|back extension hold/i },
  { key: 'carry', label: 'Taşıma ve kavrama', desc: 'Yük taşıma, statik tutuş, asılı kalma ve kavrama kapasitesi.', re: /farmer|suitcase carry|waiter.?s carry|overhead carry|rack carry|front rack walk|loaded carry|dead hang|plate pinch|grip|wrist roller|towel hang/i },
  { key: 'power', label: 'Patlayıcı / balistik güç', desc: 'Sıçrama, atış, sprint ve olimpik kaldırış türevleri.', re: /power clean|hang clean|clean and jerk|\bsnatch\b|jerk\b|box jump|broad jump|vertical jump|jump squat|jump lunge|depth jump|bounding|medicine ball|med ball|slam|sprint|high pull|push jerk|power jerk/i },
  { key: 'conditioning', label: 'Kondisyon ve lokomosyon', desc: 'Koşu, bisiklet, kürek ergometresi, merdiven, ip ve sürekli hareket temelli çalışmalar.', re: /treadmill|running|\brun\b|walking|\bwalk\b|cycling|\bbike\b|stationary cycle|rowing machine|rowing\b|rower|ergometer|ski.?erg|elliptical|stairmaster|stepmill|jump rope|battle rope|sled push|sled pull|prowler|assault bike|air bike|swimming|swim|burpee|mountain climber|jumping jack|bear crawl|shadow boxing/i },
  { key: 'mobility', label: 'Mobilite ve aktivasyon', desc: 'Eklem hareketliliği, rotator manşet, bant aktivasyonu ve kontrollü hazırlık çalışmaları.', re: /mobility|stretch|foam roll|band pull.?apart|external rotation|internal rotation|clamshell|monster walk|shoulder dislocate|world.?s greatest|thoracic rotation|ankle mobility|hip opener|scapular wall slide|y.?t.?w raise/i },
  { key: 'accessory', label: 'İzolasyon ve aksesuar', desc: 'Curl, extension, raise, fly, calf, leg curl, abdüksiyon/adduksiyon ve tek eklemli çalışmalar.', re: /curl|extension|lateral raise|front raise|rear delt fly|reverse fly|fly\b|pec deck|crossover|cable raise|shrug|leg curl|hamstring curl|calf raise|tibialis|abduction|adduction|kickback|wrist curl|wrist extension|preacher|concentration|triceps pushdown|pressdown|skull crusher|pullover|glute kickback|donkey kick/i },
  { key: 'review', label: 'İncelenecek / otomatik tanınmayan', desc: 'Hareket adı veritabanı ve anahtar kelimelerle güvenle eşleşmedi; elle sınıflandırılabilir.', re: null }
];

const PATTERN_BY_KEY = Object.fromEntries(AILELER.map(p => [p.key, p]));

let movementPeriod = 30;

function dateOf(row) {
  const d = new Date(row?.created_at || row?.date || 0);
  return Number.isFinite(d.getTime()) ? d : null;
}

function movementOverrides() {
  const s = oturum();
  s.__meta_movement_overrides ||= {};
  return s.__meta_movement_overrides;
}

function classifyMovement(ex) {
  const name = String(ex?.name || '');
  const override = movementOverrides()[normalizeExerciseName(name)];
  if (override && PATTERN_BY_KEY[override]) return { key: override, source: 'manual', confidence: 'Kullanıcı sınıflandırması' };
  if (ex?.movementPattern && PATTERN_BY_KEY[ex.movementPattern]) return { key: ex.movementPattern, source: 'metadata', confidence: 'Hareket verisi' };
  const classifierOrder = ['power','conditioning','mobility','carry','trunk','accessory','hip','knee','push','pull'];
  const found = classifierOrder.map(key => PATTERN_BY_KEY[key]).find(p => p && p.re && p.re.test(name));
  if (found) return { key: found.key, source: 'name', confidence: 'İsim eşleşmesi' };
  const info = kasBilgisi(ex);
  const key = info.muscleKey;
  const type = String(info.type).toLowerCase();
  if (type.includes('izol') || type.includes('isolation')) return { key: 'accessory', source: 'muscle-fallback', confidence: 'Kas grubu/tür tahmini' };
  if (key === 'karin') return { key: 'trunk', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'gogus') return { key: 'push', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'sirt') return { key: 'pull', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'quad') return { key: 'knee', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (key === 'hamstring' || key === 'kalca') return { key: 'hip', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  if (['omuz','biceps','triceps','onkol','baldir'].includes(key)) return { key: 'accessory', source: 'muscle-fallback', confidence: 'Kas grubu tahmini' };
  return { key: 'review', source: 'unmatched', confidence: 'Elle kontrol önerilir' };
}

function collectMovement(days) {
  const cutoff=Date.now()-days*GUN_MS;
  const groups=Object.fromEntries(AILELER.map(p=>[p.key,{...p,sets:0,exerciseMap:new Map(),days:new Set()}]));
  let totalSets=0;
  gecmisListesi().forEach(row=>{
    const date=dateOf(row); if(!date || date.getTime()<cutoff) return;
    const day=getLocalDateKey(gunZamani(date));
    exList(row).forEach(ex=>{
      const sets=calismaSeti(ex); if(!sets) return;
      const result=classifyMovement(ex), group=groups[result.key]||groups.review;
      group.sets+=sets; totalSets+=sets; group.days.add(day);
      const exKey=normalizeExerciseName(ex.name);
      const item=group.exerciseMap.get(exKey)||{name:ex.name||'İsimsiz hareket',sets:0,days:new Set(),source:result.source};
      item.sets+=sets; item.days.add(day); item.source=result.source;
      group.exerciseMap.set(exKey,item);
    });
  });
  return { groups, totalSets, movements:[...Object.values(groups)].reduce((n,g)=>n+g.exerciseMap.size,0) };
}

export function renderMovementPanel(panel) {
  const data=collectMovement(movementPeriod);
  const groups=Object.values(data.groups).sort((a,b)=>b.sets-a.sets);
  const max=Math.max(1,...groups.map(g=>g.sets));
  const selectors=AILELER.map(p=>`<option value="${p.key}">${escapeHtml(p.label)}</option>`).join('');
  panel.innerHTML=`
    <div class="tf3-tabs" role="group" aria-label="Hareket analizi dönemi">${[[7,'7 gün'],[30,'30 gün'],[90,'90 gün']].map(([d,l])=>`<button class="feature-action ${movementPeriod===d?'active':''}" data-tf3-move-days="${d}">${l}</button>`).join('')}</div>
    <div class="tf3-pattern-list">${groups.filter(g=>g.sets>0).map(g=>{
      const items=[...g.exerciseMap.values()].sort((a,b)=>b.sets-a.sets);
      return `<details class="tf3-pattern" ${g.key==='review'?'open':''}><summary><div class="tf3-pattern-head"><div><b>${escapeHtml(g.label)}</b><small>${escapeHtml(g.desc)}</small></div><div class="tf3-pattern-value"><strong>${sayiYaz(g.sets)}</strong><small>set · ${g.days.size} gün</small></div></div><div class="tf3-pattern-track"><span style="width:${Math.max(1,g.sets/max*100)}%"></span></div></summary><div class="tf3-pattern-exercises">${items.map(item=>`<div class="tf3-pattern-exercise"><div><b>${escapeHtml(item.name)}</b><small>${sayiYaz(item.sets)} set · ${item.days.size} gün</small></div><label class="tf3-override-label">Aileyi düzelt<select class="tf3-override" data-exercise="${escapeHtml(item.name)}" data-current="${g.key}"><option value="">Otomatik sınıflandırma</option>${selectors}</select></label></div>`).join('')}</div></details>`;
    }).join('') || '<div class="tf3-empty">Bu dönemde tamamlanmış çalışma seti kaydı bulunmuyor.</div>'}</div>
  `;
  panel.querySelectorAll('[data-tf3-move-days]').forEach(btn=>btn.onclick=()=>{movementPeriod=Number(btn.dataset.tf3MoveDays);renderMovementPanel(panel);});
  panel.querySelectorAll('.tf3-override').forEach(select=>{
    const currentOverride=movementOverrides()[normalizeExerciseName(select.dataset.exercise)] || '';
    select.value=currentOverride;
    select.onchange=()=>{
      const name=select.dataset.exercise, key=select.value;
      if(!key) delete movementOverrides()[normalizeExerciseName(name)];
      else movementOverrides()[normalizeExerciseName(name)]=key;
      kaydetSonra();
      showAppToast(key?'Hareket ailesi kaydedildi.':'Otomatik sınıflandırmaya dönüldü.');
      renderMovementPanel(panel);
    };
  });
}

