# Görev 007 — Ghoul ve iskelet düşmanları

23 Aralık 2026. [Görev metni](../gorevler/gorev_007.md)

## Yapılanlar

- `tools/convert-rig.js` eski rig paketlerini motor rig/klip biçimine dönüştürüyor. Parça sırası, pivot, dönüş, süre ve olay zamanları korunuyor. Görseller yeniden üretilmedi; aynı içerikli PNG tek kez saklanıyor. Kaynak ZIP dosyaları depoya eklenmedi.
- `engine/animation.js` anahtarlı klip örnekliyor. `engine/actor.js` devriye, algılama, takip, saldırı, toparlanma, hasar, ölüm ve özel mekanikleri yönetiyor. `engine/packs.js` içerik paketlerini birleştiriyor.
- Küçük ekler: `engine/ai.js`, `combat.js` (koruma, hedef alınamama, alan yarıçapı), `world.js` (ölüm animasyonu, bölünme), `validate.js`, `game/draw.js`, `main.js`, `tools/manifest.js`, `tools/build.js`.
- F2: `editor/enemies.js` ayrı bölüm olarak eklendi (spawn, ekipman, animasyon önizleme, uzuv koparma). Panel mimarisi değişmedi. İçerik editörü üretilmiş anahtar kareleri metin alanında göstermiyor.
- Sema, hikâye, diyalog, harita, kamera, giriş ve fizik dosyaları değiştirilmedi.

## Düşmanlar ve animasyonlar

| Tür kimliği | Rig | Oyunda kullanılan | Yalnız F2 önizlemesinde |
| --- | --- | --- | --- |
| ghoul.standard | ghoul1 | idle, walk, run, hurt, death, attack_claw, attack_double, attack_bite, attack, attack_leap_kick, *_maimed, sever_* | dodge_back, dodge_forward, flip_back, jump, attack_flip_kick, scream, sniff, arm_off, death_head, death_split |
| ghoul.acid | ghoul3 | idle, walk, run, hurt, death, attack_claw, attack_spit_ball, attack_spit_rain, *_maimed, sever_* | arm_off |
| ghoul.red | ghoulred | standart listesi, bicak_saldir, attack_diken_top, diken_blok | standart listesi, diken_cikar |
| ghoul.grave | ghoulgrave | standart listesi, gom, yer_alti_yuru, cik, bol | standart listesi |
| ghoul.grave-front / grave-back | gravefront / graveback | idle, walk, attack, hurt, death | yok |
| skeleton | skeleton | idle, walk, run ve silahlı halleri, draw, attack_slash, attack_thrust, block, hurt, death | yok |
| skeleton.crossbow | skeleton | idle, walk, run, shoot, hurt, death | yok |

## Ekipman

Silah: kısa kılıç, uzun kılıç (kesme ve saplama), gürz, balta, çivili sopa, çekiç (kesme), mızrak (saplama, +32 menzil). Kalkan: yuvarlak, dikdörtgen, damla, metal veya yok. Kafa: tek seçenek. Arbalet ayrı tür. Bütün kombinasyonlar tek rigi kullanıyor.

## Geçici test değerleri

Ölçek 0,065 (yedi rigde aynı). Sema hasarı 24.

| Tür | Can | Hasar | Yürüme / koşu | Algı | Saldırı arası | Ruh |
| --- | --- | --- | --- | --- | --- | --- |
| Ghoul | 90 | 10 | 12 / 59 | 280 | 1,0 s | 40 |
| Asit | 110 | 9 (damla 6) | 7 / 25 | 300 | 1,6 s | 60 |
| Kırmızı | 120 | 12 | 12 / 59 | 300 | 1,0 s | 70 |
| Mezar | 90 | 10 | 12 / 59 | 320 | 1,0 s | 40 |
| Yarılar | 35 | 6 | 16 | 260 | 1,0 s | 20 |
| İskelet | 80 | silaha göre 10–16 | 11 / 43 | 280 | 0,9 s | 50 |
| Arbaletli | 60 | 10 | 11 / 43 | 320 | 1,4 s | 50 |

Saldırı arası klip süresine eklenir. Menzil vuruş olayından hesaplanır. Uzun menzilliler ve ok, asit, koruma, gömülme ayarları `game/packs/enemy-types.json` içindedir. Yürüme hızları rigin kendi adım hızıdır; mevcut düşmanlardan (83) belirgin yavaştır.

## Eksikler ve sınırlamalar

- `ghoul_fx.js` doğrudan taşınmadı. Asit mevcut mermi sistemiyle: top düz daire, yağmur 56 yerine 7 damla, birikinti düz şerit. Spor bulutu basit daire.
- Otomatik kopma yalnız can %60 altında ön kol. Diğer uzuvlar F2 ile denenir. Bacak kaybı yalnız takip hızını yarılar.
- Mezar ghoul can %35 altında bölünür. Tek vuruşla ölürse bölünmez. Bu koşul paket belgesinde yoktu, geçici karardır.
- Vuruş daireleri kare olarak uygulanır. Hurtbox animasyon pozunu izlemez.
- Ghoullar eğik duruşları nedeniyle Sema’nın yaklaşık yarı boyunda görünür. Ölçek onayı bekliyor.
- Canlı elle oynanış hissi, denge, fiziksel gamepad, mobil, Safari, Firefox ve canlı dağıtım sınanmadı.

## Testler

- `npm test`: 39/39 geçti (25 mevcut, 14 yeni).
- `npm run build`: başarılı.
- `python3 tests/browser.py` ve `python3 tests/viewport.py`: Chromium’da geçti.
- Headless Chromium’da bütün türlerin seçili pozları görsel olarak incelendi; her animasyonun her karesi gözle incelenmedi. F2 spawn, önizleme, ekipman ve editör akışı hata vermedi. 16 varlıkla panel 60 FPS gösterdi.
- Dönüştürücü komut satırından yeniden çalıştırıldı ve aynı çıktıyı üretti.
- İlk tarayıcı koşusu, içerik editöründeki büyük klip metni nedeniyle zaman aşımına uğradı. Düzeltme sonrası geçti.
