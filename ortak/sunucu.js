/* Sunucuya giden tek kapı. Adres ve anahtar herkese açıktır; yetki sürü üyelik anahtarında ya da hesap oturumundadır.
   Tablolar dışarıya kapalıdır, yalnız suru_*, bildirim_*, hesap_* ve yedek_* işlemleri çağrılabilir (Supabase projesi gym-food-suru).
   Sürüsü ve hesabı olmayan telefondan hiçbir istek çıkmaz. */
const ADRES = 'https://vqyzirewhffayukgsksa.supabase.co/rest/v1/rpc/', ACIK = 'sb_publishable_KShSVPcmABIW8oK-YLUMJQ_t0XCQbNG';
const SOZ = { KOD_YOK: 'Bu kodla bir sürü bulamadım. Kodu yeniden kontrol et.', TAKMA_DOLU: 'Sürüde bu adı kullanan biri var, başka bir ad seç.', SURU_DOLU: 'Bu sürü dolu, en çok 10 kişi olabilir.', DOLU: 'Şu an yeni sürü açılamıyor.', GUN: 'Telefonunun tarihi yanlış görünüyor. Ayarlardan düzelt.', KURUCU_DEGIL: 'Bu kişi son 3 günde uygulamaya girmiş. Onu yalnız sürüyü kuran çıkarabilir.', UYE_YOK: 'Bu sürüde artık değilsin.', YAVAS: 'Çok hızlı yazıyorsun, birkaç dakika bekle.', DURTULDU: 'Onu az önce dürttün. 3 saat sonra yeniden dürtebilirsin.',
  AD_DOLU: 'Bu kullanıcı adı alınmış, başka bir ad seç.', COK_ACILDI: 'Bu internetten bugün çok fazla açıldı. Yarın yeniden dene ya da mobil internetini kullan.', HESAP_DOLU: 'Şu an yeni hesap açılamıyor.', OTURUM_YOK: 'Oturumun kapanmış. Yeniden giriş yap.', YEDEK_BUYUK: 'Yedek çok büyük, gönderilemedi.' };
export async function cagir(ad, govde, { keepalive = false, sure = 12000 } = {}) {
  const kes = new AbortController(), z = setTimeout(() => kes.abort(), sure); let r, m;
  try { r = await fetch(ADRES + ad, { method: 'POST', headers: { apikey: ACIK, 'content-type': 'application/json' }, body: JSON.stringify(govde), signal: kes.signal, keepalive, credentials: 'omit', referrerPolicy: 'no-referrer' }); m = await r.text(); }
  catch { throw Object.assign(new Error('Sunucuya ulaşamadım. İnternetini kontrol et.'), { kod: 'AG' }); } finally { clearTimeout(z); }
  let j = null; try { j = m ? JSON.parse(m) : null; } catch { /* gövde yoksa sorun değil */ }
  if (!r.ok) throw Object.assign(new Error(SOZ[j?.message] ?? 'Sunucu şu an cevap vermiyor. Biraz sonra yeniden dene.'), { kod: j?.message ?? String(r.status) });
  return j;
}
