# Güncel durum

## Görev ve tarih

Görev 02 — Ghost Engine ve oynanabilir sandbox · 22 Aralık 2026

Altı sahne, tarayıcı oyunu, F2 araçları ve statik dağıtım çalışıyor. Şartnamenin tüm üretim özellikleri tamamlanmadı. Aşağıdaki sonuçlar örnek içerik ve test ortamı içindir.

## Tamamlanan işler

- Sabit adım, duraklatma, Canvas 2D, kamera, parallax, eğim, platform, duvar, tavan ve üç giriş profili.
- JSON proje yüklemesi, manifest, eksik medya için kutu ve sessiz oynatma, sentetik sprite, hiyerarşik rig, hazır ve prosedürel pozlar, zaman aralığına dayalı olaylar.
- Kılıç, combo, hava saldırısı, kırbaç, grapple, maske, açığa çıkarma ve bağlama duası, rüzgâr mermisi, dash, hareket perkleri, asit alanı, ruh puanı ve üç fazlı boss.
- Köy, han, araba, savaş alanı, yan oda ve kale. NPC, üç cevap tonu, görev, keşif, atlanabilir sinematik, ekipman, iksir, çark ve yedekli kayıt.
- F2 inceleme ve test araçları, harita ve klip önizlemesi, form ve JSON düzenleme, dosya aktarımı, mock ses önizlemesi ve geliştirici araçlarından ayrılmış build.

## Değiştirilen dosyalar

index.html, style.css, main.js, package.json, .gitignore, engine/, game/, assets/, editor/, tests/ ve tools/ eklendi veya dolduruldu. README.md, RAPOR.md, docs/ASSET_SPEC.md, docs/DECISIONS.md ve docs/TEST_PLAN.md güncellendi. reference/ boş kaldı.

## Çalıştırılan testler ve gerçek sonuçları

- Node 24.22.3 ile ilk yedi aşama sonunda sırasıyla 4, 6, 9, 11, 13, 15 ve 17 test geçti. İlk kurulumda boş test dizini yüzünden sıfır test bulundu. Dizinler oluşturuldu ve gerçek testler çalıştırıldı.
- Son `npm test` çalışmasında 24 test geçti, başarısız veya atlanan test yok. Köy geçişinde x=804 konumunda takılma yeniden üretildi ve düzeltildi. İki yönlü yürüyüş regresyon testi geçti. 30 oda değişiminde 9.000’den fazla simülasyon adımında mermi ve alan sayıları test sınırında kaldı.
- `npm run build` başarılı. Manifestte proje, sentetik PNG ve kılıç sesi var. dist çıktısında editör, ses backend’i ve testler yok.
- Python Playwright ve Chromium ile geliştirme ve üretim sürümlerinde oyun döngüsü, hareket, çanta, perk, çark, kaydetme, yükleme, bozuk kayıt, yedekten dönüş, görev kabulü, sinematik atlama ve harita denendi. İki koşuda da konsol ve sayfa hatası görülmedi.
- Geliştirme sürümünde ayrıca F2, sprite ve rig seçimi, sahne değişimi, saldırı girişleri, mock ses önizlemesi, klip olayı düzenleme, geçersiz JSON, proje dışa/içe aktarımı, boş medya manifesti ve test oturumunda kayıt koruması denendi. Üretim sürümünde F2 paneli açılmadı.

## Kısmen tamamlanan işler

- AI menzil, süre, durum ve faz parametrelerini veriden alır. Geçiş önceliği kodda. Ruh durumları ve dua etkileri örnek düzeydedir. Ödüller ve düşman ganimeti ruh puanı verir.
- Editörler mevcut kayıtların görsel ve form tabanlı düzenlenmesini destekler. Yeni kayıt, ayrıntılı geometri ve karmaşık bağlantılar JSON ile girilir. Oturum ayarları dışa aktarılabilir. Kalıcı dosya değişimi elle yapılır.
- Animasyonlarda geçiş anında yeni klip devreye girer. Fizik eksen bazlı tarama, mermi en fazla bir piksel aralıklı örnekleme kullanır. Gelişmiş dönüşümlü çarpışma ve bütün uç hızlar doğrulanmadı.
- Ses hizmeti yerel test tonu, toplu istek, hash önbelleği ve yeniden üretme içerir. ElevenLabs istek biçimi enjekte edilen sahte aktarım ile sınandı. Sunucu yalnız mock kullanır. Önbellek süreç belleğindedir.
- Kayıt sürümü 1. Keşif, oyuncu, görev, çark, ekipman, perk ve ayarlar korunur. Düşmanların anlık konumu, geçici etkiler ve oda içi savaş durumu yeniden yüklenmez.

## Test edilemeyen özellikler

Gerçek Xbox ve PlayStation donanımı, farklı tarayıcılar, düşük güçlü cihazlar, uzun süreli bellek ve FPS, gerçek ses miksajı, tüm rig maskeleri ve varyantları doğrulanmadı. Eski rig dosyaları ve Python araçları sağlanmadı. Legacy uyumluluğu bilinmiyor. Canlı ElevenLabs çağrısı ve ücretli ses üretimi yapılmadı.

## Henüz yapılmayan işler

Tam diyalog ve hikâye, nihai harita ve medya, altı duanın ayrı nihai tasarımları, genel davranış grafiği, klipler arası poz harmanlama, eski kayıt dönüşümleri, canlı ses servisini etkinleştirme ve kalıcı ses üretim arşivi yok.

## Bilinen hatalar ve sınırlamalar

Kayıt erişimi tarayıcının yerel depolama iznine bağlıdır. Özel proje verisi tek JSON paketidir. Doğrulama sık kullanılan biçimleri ve bağlantıları kontrol eder, her olası bozuk içerik kombinasyonu için garanti vermez. Editör bölümünü değiştirmeden önce taslağı doğrulamak gerekir. Üretim paketi HTTP kökünden sunulmalıdır.

## Alınan mimari kararlar ve gerekçeleri

Ortak simülasyon engine/ altında. Oyun ekranları, denge ve örnek veriler game/ altında. Bağımlılık kurmadan çalışmak için Node yerleşik araçları kullanıldı. Normal kaydı korumak amacıyla oyun durumunu değiştiren F2 denemelerinde kayıt yazımı kapanır. [Karar kaydı](docs/DECISIONS.md) ayrıntıları içerir.

## Kullanıcı kararı gerektiren konular

İlk denge, perk maliyetleri, eşikler, aktif süre, son kullanılan Soul Water süresinin geçerli olması ve bedelin yukarı yuvarlanması sandbox varsayımlarıdır. Test metinleri kesin hikâye kararı oluşturmaz. Eski rig eşlemesi gerçek örneklere bağlıdır.

## Bir sonraki göreve hazırlık

İlk gerçek sprite, rig ve harita örneğini sentetik içerikle aynı testlerden geçir. Cihaz matrisi ve hedef kare bütçesiyle performansı ölç. Üretim içeriğinden önce hikâye ve denge kararlarını netleştir.

## Nasıl çalıştırılır ve test edilir

Depo kökünde `npm run dev` ile başlat. `npm test`, ardından `npm run build` çalıştır. Sunucu açıkken `python tests/browser.py` ile iki sürümü kontrol et. [README](README.md) kurulum, kontrol ve editör kullanımını açıklar.

## Kısa görev geçmişi

- 02 · Oynanabilir sandbox, geliştirme araçları, testler ve üretim paketi hazırlandı.
- 01 · Proje kuralları, teknik şartnameler ve klasör yapısı oluşturuldu.
