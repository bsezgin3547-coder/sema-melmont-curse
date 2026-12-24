# Görev 008 — Ana hikâyenin oynanabilir akışa entegrasyonu

23 Aralık 2026. Kaynak senaryo: `HIKAYE_FINAL.md` (LORE.md ile çelişen yerde bu dosya esas alındı).

## Yapılanlar

- Başlık ekranı, yeni oyun, Sema/Sera seçimi ve devam et. Prologdan iki sona kadar on bölüm oynanabiliyor.
- Hikâye motoru veri komutlarıyla çalışıyor (`engine/script.js`, `engine/condition.js`). Yeni sahne, görev, diyalog ve sinematik JS istemiyor. İçerik PR #7'deki paket sistemiyle yükleniyor.
- Senaryo 12 pakete ayrıldı (`game/packs/story.*.json`): 10 bölüm, ortak çekirdek ve hanlar. 430 diyalog düğümü.
- Boss'lar geçici karşılaşma olarak benzersiz kimliklerle eklendi. Han, oda kiralama, dinlenme, görev ve ödül akışları, ihanet, ruh âlemi ve iki son bağlandı.
- F2 hikâye editörü: sahne adımları, diyalog ve seçenekler, görev aşamaları ve değerler, sinematik kareleri, geçici test araçları, JSON indirme ve yükleme. Taslak (dışa aktarılabilir) ve geçici oturum ekranda ayrı gösteriliyor.
- Seçenek repliklerine ses kimliği ve çalma eklendi.
- [Hikâye asset listesi](../docs/HIKAYE_ASSET_LISTESI.md); `node tools/story_assets.js` ile paketlerden yeniden üretilir.

## Değişen dosyalar

- Motor: `engine/script.js`, `condition.js` (yeni), `story.js`, `world.js`, `packs.js`, `validate.js`, `save.js`
- Editör: `editor/story.js`, `driver.js` (yeni), `panel.js`
- Oyun: `main.js`, `game/menus.js`, `draw.js`, `skyline.js`, `project.json`, `style.css`, `game/packs/story.*.json`
- Test ve araç: `tests/story_flow.test.js`, `story_browser.py`, `editor_browser.py`, `browser.py`, `viewport.py`, `tools/story_assets.js`
- Belge: `docs/ASSET_SPEC.md`, `TEST_PLAN.md`, `DECISIONS.md`, `HIKAYE_ASSET_LISTESI.md`, `RAPOR.md`

Sema animasyonları, düşman rigleri, kamera ve fizik değiştirilmedi. `world.js` değişiklikleri altın, hikâye düşmanlarının yeniden doğması, kapı koşulları, NPC konuşması ve yolculukla sınırlı.

## Kararlar

- Altın ve ruh puanı ayrı kaynak.
- Finalde 1. ve 2. seçenek iyi son, 3. seçenek kötü son. Senaryo seçenekleri tanımlıyor; 1 ve 2'nin metinleri ayrıca tek tek onaylanmadı.
- Onaylanan geçici değerler, hepsi veriden değişir: ilk Daelish dövüşü Daelish yarı canda veya Sema canı bitince sona erer; ghoul tuzağı azami canın %10'u; prolog, bataklık, general ve ağıt ödülleri 200 altın (veba ödülü senaryoda 200); Arnin köydeyken boss ruhu aktarımı yalnız gizli bayrak.
- Başlangıç ruh puanı hikâyede 0, oda ücreti 15.
- Nalenia ve son Daelish'te motorun faz sistemi hasarı ve hızı ikiye katladığı için geçici faz ve mermi kaldırıldı: Nalenia 440 can, 11 hasar; son Daelish 520 can, 13 hasar. **İkinci faz henüz yok.**

## Eksikler ve sınırlamalar

- Boss mekaniği ve görselleri, haritalar, portreler, sinematik görselleri, müzik ve sesler geçici veya yok.
- Japonca yalnız senaryodaki taslak satırlarda var; diğerleri boş. Yeni Japonca yazılmadı.
- Arc III ruh görünümü ve ruha özel mekanik yok.
- Seçenek sesi ile sonraki replik üst üste binebilir; ses kuyruğu yok.
- Diyalog ve sinematik sırasında kayıt yapılamaz. F2 test aracı kullanılan oturumda normal kayıt kapanır.
- Eski "İçerik editörü" dışa aktarımı hikâye paketlerini de `project.json` içine birleştirir; hikâye için Hikâye editörü kullanılmalı.
- Açık PR #4 `RAPOR.md`, `docs/` ve derleme aracında çakışabilir.

## Senaryoda belirsiz veya eksik olanlar

- LORE'da Arnin için "ailesi kayboldu, muska annesinden" ile "yetim" anlatımları çelişiyor.
- LORE'un "Üç arc" bölümü ikinci komutanı belirsiz bırakıyor; senaryo Sir Woof ve Nalenia diyor, senaryo uygulandı.
- Muhtarın veba ödülü konuşması, kraliçenin açıklaması, rahip ödülü gibi satırlar kaynakta yok. Uydurulmadı; sahne notu olarak gösteriliyor.
- "Köyün muhtarıyla konuşun" iş satırı yalnız görevi muhtarın verdiği yerlerde var; başkentte bilgi satırı kullanıldı; bataklık ve katedralde iş seçeneği yok.
- "Başka yolcular gördün mü?" yalnız prologda. Bataklık hanında oda ücretsiz varsayıldı.
- "Arabada uyu" ve birkaç arayüz etiketi eklendi. Yaklaşık altı sahne notunda özne eklendi veya cümle bölündü; diğer metinler kaynakla aynı.
- Çocuk adını söyleyene kadar "Çocuk" olarak ve portresiz görünüyor.
- "05 — Oburluk" bölüm başlığı açığa çıkmadan önce gösteriliyor. Başlık kaynaktan; ipucu riski için onay gerekli.

## Testler

- `npm test`: 53/53 geçti (PR #7 sonrasındaki 39 test ve 14 yeni hikâye testi).
- `npm run build`: başarılı.
- `tests/browser.py` (geliştirme ve dist), `tests/viewport.py` (DPR 1 ve 2): Chromium'da geçti, konsol hatası yok.
- `tests/editor_browser.py`: geçti. İlk koşular üç hata gösterdi ve düzeltildi: kimlikler büyük harfle görünüyordu, ilk diyalog düğümü düzenlenemeyen bir sandbox düğümüydü, son seçenek silinince taslak geçersiz kalıyordu.
- `tests/story_browser.py`: geçti. Sema ile 1. final seçeneği, Sera ile 3. final seçeneği ve kaydet-devam et. İlk boss gerçek girişle dövüşüldü (sonuç kaydedilmedi), diğer dövüşler çoğunlukla F2 ile geçildi.
- Yalnız kılıç kullanan bir betikle on karşılaşmanın onu da ölmeden geçildi (depoya eklenmedi).
- Bağımsız denetim yapılamadı: denetçi oturumu kullanım sınırına takıldı. Kontroller aynı oturumda yapıldı.
- Sınanmadı: insan eliyle baştan sona oynanış, boss'ların çoğunda gerçek girişle tarayıcı dövüşü, fiziksel gamepad, mobil, Safari, Firefox, canlı dağıtım.
