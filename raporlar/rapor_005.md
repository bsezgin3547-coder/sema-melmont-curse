# Görev 005 — Sema’nın ilk sprite entegrasyonu

23 Aralık 2026. Ana dalın `45bba30` commit’indeki iki kullanıcı WebP dosyası kullanıldı. Açık PR #4, 003 ve 004 numaralı raporları içerdiği için bu rapora 005 numarası verildi.

## Yapılan işler ve kararlar

- Sema durduğunda sağa bakan idle resmi çiziliyor. Yatay yer değiştirmeyle koşu döngüsü başlıyor, sola bakarken mevcut Canvas dönüşümü çizimi aynalıyor. Durduğunda koşu saati sıfırlanıyor. Saldırının olay zamanlaması kendi klibinden okunuyor.
- Varsayılan koşu hızı 16 FPS. F2 panelindeki Koşu FPS alanı oturum için 12–24 arasında tam sayı alıyor. Box, sprite ve rig inceleme seçenekleri kullanılabilir.
- Idle 402 × 1416, koşu atlası 2151 × 400. Alfa kanalı sekiz ayrı yatay aralık verdi. Kare genişlikleri sırasıyla 243, 215, 231, 247, 267, 224, 226 ve 222 piksel. Her kare için atlasın tam yüksekliği korunuyor.
- Yaklaşık 163 cm’lik ayakta duruşu, mevcut 60 dünya pikseli karakter yüksekliğiyle eşledik. Kaynak çözünürlükleri farklı olduğu için idle ve run ayrı kaynak ölçeği kullanıyor. Koşunun tüm karelerinde ölçek 0,145 ve zemin çizgisi y=395. Dördüncü pozun ayak ucu diğer temas pozlarından 18 kaynak piksel yukarıda kalıyor. Yüzün ön kenarıyla yatay pivot arası her karede 90 kaynak pikseli. Gövde, hurtbox ve saldırı hacimleri mevcut tanımlarını kullanıyor.

## Değiştirilen dosyalar

| Dosya | Değişiklik |
| --- | --- |
| game/project.json | Idle ve run klipleri, oyuncu bağlantıları, alfa sınırları ve ayak noktaları |
| engine/animation.js, engine/world.js, engine/validate.js | Hareket klibi seçimi, koşu saati ve içerik bağlantısı kontrolü |
| main.js, game/draw.js, editor/panel.js | Varsayılan görünüm, çizim hızı ve oturum ayarı |
| tests/browser.py, tests/sema_browser.py | Gerçek Canvas çizimi, kaynak alfa kanalı, zamanlama ve yön kontrolleri |
| README.md, docs/ASSET_SPEC.md, RAPOR.md ve bu rapor | Kullanım, ölçek ve hizalama kararları, sonuçlar |

## Testler ve sonuçlar

- Node 24.22.3 ile `npm test` çalıştırıldı. Mevcut 24 testin tamamı geçti.
- `npm run build` başarılı. Manifestteki beş girdiden ikisi Sema’nın WebP dosyaları. İki kaynağın da dist altındaki kopyası `cmp` ile bayt düzeyinde eşleşti.
- `python tests/browser.py` ile yerel geliştirme ve statik üretim paketi Chromium’da sınandı. Mevcut oyun, kayıt, editör ve F2 kontrolleri geçti. Yeni senaryo yüklenen atlasın alfa sütunlarını, sekiz karenin sırasını ve döngüyü, sağ/sol aynalamayı, idle’a dönüşü, ortak zemin ve ölçeği kontrol etti. Geliştirmede 12, 16 ve 24 FPS, üretimde 16 FPS çizimleri ölçüldü.
- Yeni testin ilk denemesinde Canvas çizimlerini kaydeden tarayıcı betiği çağrılmadığından ölçüm başlayamadı. Başlatma düzeltildi. Ek bir turda gerçek süre de ilerlediği için bir saniyelik 24 FPS ölçümüne fazladan kare girdi. Ölçüm sırasında Playwright saati duraklatılarak yalnız testin ilerlettiği süre kullanıldı. Son tam koşu her iki ortamda da geçti. Köy sahnesindeki idle ve koşu pozları Chromium ekran görüntülerinde ayrıca gözden geçirildi.

## Sınırlamalar

Titreme kontrolü Chromium Canvas çizimlerine, kaynak pozu ölçümlerine ve sabit zeminde iki yönlü harekete dayanıyor. Fiziksel cihazlarda, farklı ekran yenileme hızlarında, Firefox ve Safari’de görsel değerlendirme yapılmadı. Ana dalın mevcut build komutu ve yerel geliştirme sunucusu kullanıldı. Ayrı statik geliştirme build’i açık PR #4 kapsamında.
