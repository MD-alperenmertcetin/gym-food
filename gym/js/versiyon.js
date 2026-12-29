// Aynı hareketin versiyonları: bench press için dambıl, makine, Smith... Ad ve kasa bakarak aileyi bulur.
const AILE = {
  gogus: [['egimli', /incline(?!.*fly)/i], ['acis', /fly|crossover|pec deck|svend|pullover|hex|plate/i], ['dips', /dips/i], ['press', /press|push-up/i]],
  sirt: [['pullover', /straight-arm|pullover/i], ['dikey', /pulldown|pull-up|chin-up/i], ['row', /row/i], ['shrug', /shrug/i], ['kaldiris', /deadlift|rack pull|hyperextension|good morning/i]],
  omuz: [['yan', /lateral/i], ['arka', /rear|reverse pec|face pull|y-raise/i], ['on', /front/i], ['cekis', /upright|cuban/i], ['press', /press|push-up/i]],
  biceps: [['notr', /hammer|reverse|zottman/i], ['curl', /curl/i]],
  triceps: [['ustu', /overhead|french|skull/i], ['press', /press|dip|push-up/i], ['asagi', /pushdown|kickback|extension/i]],
  quad: [['tek', /lunge|split|step-up|pistol/i], ['acis', /extension|sissy/i], ['squat', /squat|leg press/i]],
  hamstring: [['curl', /leg curl|single-leg curl|nordic|glute-ham/i], ['mentese', /deadlift|rdl|swing|pull-through|hyper/i]],
  kalca: [['itis', /thrust|bridge|frog/i], ['yana', /abduct|clamshell|lateral walk/i], ['geri', /kickback|extension|deadlift/i], ['tek', /lunge|step-up/i]],
  baldir: [['oturarak', /seated/i], ['ayakta', /raise|pump/i]],
  karin: [['bacak', /leg raise|knee|toes|v-up|reverse crunch/i], ['donus', /twist|woodchop|pallof|side/i], ['sabit', /plank|rollout|dead bug|dragon/i], ['crunch', /crunch|sit-up|coaster/i]],
  onkol: [['bilek', /wrist|curl/i], ['tutus', /hold|walk/i]]
};
export const aile = (ad, kas) => { const a = AILE[kas]?.find(([, re]) => re.test(ad)); return a ? `${kas}:${a[0]}` : ''; };
export const alet = (ad) => (/smith/i.test(ad) ? 'Smith makinesi' : /machine|pec deck|leg press|hack|pendulum|leg extension|leg curl|pulldown|ghr|coaster/i.test(ad) && !/cable/i.test(ad) ? 'Makine' : /cable|rope|pushdown|face pull|crossover/i.test(ad) ? 'Kablo' : /dumbbell|arnold|hammer|goblet|kroc|concentration|zottman/i.test(ad) ? 'Dambıl' : /barbell|ez bar|bench press|deadlift|squat|overhead press|pendlay|t-bar|landmine|skull|rdl/i.test(ad) ? 'Halter' : /push-up|pull-up|chin-up|dips|plank|crunch|sit-up|raise|lunge|bridge|bodyweight|nordic|step-up/i.test(ad) ? 'Vücut ağırlığı' : '');

// Aslına en yakın versiyon önde: adında yeni bir özellik (decline, tek kol, ağırlıklı...) olmayan ve başka aletle yapılan
const OZELLIK = ['incline', 'decline', 'weighted', 'single', 'guillotine', 'floor', 'landmine', 'deficit', 'pause', 'box', 'zercher', 'cyclist', 'low bar', 'push press', 'bradford', 'kroc', 'meadows', 'seal', 'pendlay', 'jm', 'tate', 'spider', 'drag', 'bayesian', '21s', 'crucifix', 'waiter', 'b-stance', 'kettlebell', 'curtsy', 'svend', 'handstand', 'pistol', 'egyptian', 'lean-away', 'donkey', 'close-grip', 'diamond'];
export const yakinlik = (asil, ad) => { const a = asil.toLowerCase(), b = ad.toLowerCase(); return (alet(asil) !== alet(ad) ? 1 : 0) - 3 * OZELLIK.filter(o => a.includes(o) !== b.includes(o)).length; };
