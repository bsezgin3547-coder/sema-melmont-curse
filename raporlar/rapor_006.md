# Görev 006 — Viewport ve kamera

23 Aralık 2026. [Görev metni](../gorevler/gorev_006.md)

## Uygulama ve kararlar

- index.html ve style.css ile oyun alanı pencereyi dolduruyor. Başlık ve kontrol rehberi Ayarlar → Yardım içinde. Çanta ve dünya haritasına ayarlardan veya mevcut kısayollarla erişiliyor.
- game/menus.js, F4 ve ayarlar düğmesi için Fullscreen API kullanıyor. Tarayıcı isteği reddederse açıklama gösteriliyor. F11 tarayıcıya ait.
- main.js boyut ve DPR değişimini çizim sırasında algılıyor. engine/core.js, game/draw.js, game/skyline.js ve engine/story.js değişken görünüm genişliğini kullanıyor. 540 mantıksal ekran birimi ve 2,1× yakınlık ile ayakta duran Sema için hedef %23,3. Kamera zeminden yükselen oyuncuyu da izliyor. F2 paneli duraklatılmışken zoom önizlemesi güncelleniyor.
- README.md ve docs/ENGINE_SPEC.md kullanımı ve koordinat dönüşümünü açıklıyor. RAPOR.md son durumu özetliyor. 003 ve 004 numaralı raporlar PR #4’te, 005 ana dalda bulunduğundan bu rapora 006 numarası verildi.

## Testler

- npm test ile 25/25 test geçti. tests/core.test.js önceki 1× kamera sınırını ve yeni yakınlıkta sarsıntı dahil ekran-dünya ters dönüşümünü kontrol ediyor.
- npm run build başarılı. python tests/browser.py ile Chromium’da geliştirme ve üretim koşuları geçti. Hazır olma seçicisi görünür ayarlar düğmesine taşındı. Mevcut idle/run, oynanış, kayıt, editör ve üretim F2 kontrolleri geçti.
- python tests/viewport.py ile 1920×1080, 390×844 ve 1600×700 boyutlarında pencere değiştirme, görünür karakter oranı, eşit x/y ölçeği, Canvas tamponu ve sayfa taşması kontrol edildi. DPR 1 ve 2 koşularında fare saldırısı, yardım menüsü, F4 ile giriş, menüden çıkış ve F2 ile canlı zoom geçti.

## Sınırlar

Ölçümler yerel Chromium’a aittir. Gerçek mobil cihaz, Safari, Firefox ve canlı workers.dev dağıtımı sınanmadı.
