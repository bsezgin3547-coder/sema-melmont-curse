# Lacrimosa rig entegrasyonu

25 Aralık 2026. Mevcut `feat/lacrimosa-rig` dalı, kaynak arşivin eklendiği `main` commit’ine (`ea465bc`) ileri alındı. Arşiv çalışma dalından kaldırıldı.

| İçerik kimliği | Klip | PNG parçası |
| --- | ---: | ---: |
| boss.lacrimosa | 11 | 11 |
| lacrimosa.attack_hand | 6 | 10 |
| lacrimosa.shield_hand | 6 | 2 |
| lacrimosa.grab_arm | 23 | 14 |
| lacrimosa.avatar | 13 | 15 |
| **Toplam** | **59** | **52** |

## İçerik ve motor

`tools/convert-rig.js` mevcut düz izli rig yolunu korur. Yeni pivot formatında orijinal kemik hiyerarşisini, tuval pivotlarını, parça koordinatlarını, flip eksenlerini, keyframe ve easing değerlerini beş ayrı `game/packs/rig.*lacrimosa*.json` paketine aktarır. Kaynak PNG’ler byte düzeyinde korunur. Koruyucu eller aynı görseli ayna dönüşümüyle kullandığından 52 parça için `assets/enemies/` altında 51 benzersiz PNG yeterlidir.

`engine/animation.js`, `engine/pivot-rig.js`, `engine/rig-effects.js` ve `engine/validate.js` yeni izlerin oynatımını ve event doğrulamasını sağlar. Döngü sarımı, tek seferlik klibin son pozu, açı, flip, miras alınan opacity ve çizim önceliği, zemin ve zincir kırpması uygulanır. Kan, darbe ve iz efektleri paketin referans çiziminden taşındı. Hareketli anchor’lar kemik ve yerleştirme matrisleriyle dünya koordinatlarına çevrilir. Veri sözleşmesi `docs/ASSET_SPEC.md` içinde açıklanmıştır.

Avatarın ilk idle pozunda görünür yükseklik 1050 kaynak pikseli. Sema’nın 60 dünya birimlik boyu 1,63 m kabul edildi. Avatarın 0,175285 ölçeği yaklaşık 184,05 dünya birimine ve 5,00 m’ye karşılık gelir. Galeri kamerayı seçilen rig'e sığdırır.

## F2 kullanımı

Sandbox’ta F2 → Rig düşmanları → **Lacrimosa rig önizlemesi**. İlk listeden rig veya sahneyi, ikinci listeden tek klibi seçin. **Baştan oynat** aynı klibi yeniden başlatır. `editor/enemies.js` ve `editor/lacrimosa.js` üzerinden koruyucu iki el, yakalama ve sıkma, avuçtan ikinci kol, kopma ve kolsuz idle, avatar koşusu ve gövde saldırısı izlenebilir. Yakalama sahnesi hedefi görsel bir kutuyla gösterir.

## Doğrulama

- Kaynak ile dönüştürülen 59 klibin tüm izleri ve event adı/zaman çiftleri, beş rigdeki kemik pivotları ve parent kimlikleri, anchor tanımları ve 52 parça için PNG baytları karşılaştırıldı.
- Chromium’da kaynak `preview/index.html` örnekleyicisiyle motorun anchor sonuçları 59 klipte beşer farklı zamanda, aynalı bir yerleştirme matrisi altında karşılaştırıldı. 1545 konum kontrolü geçti.
- `npm test` ile 83 test geçti, atlanan test yok. Mevcut test paketi ghoul ve iskelet testlerini, yeni `tests/lacrimosa.test.js` ise klip ve parça sayılarını, uç eventleri, easing, sarım ve son kare davranışını denetler.
- `npm run build` ve `npm run build:dev` ile paketler üretildi. Production çıktısında kaynak ZIP, önizleme data.js dosyası ve editör dizini bulunmadığı kontrol edildi.
- `python tests/lacrimosa_browser.py http://127.0.0.1:4196` statik geliştirme paketini gerçek Chromium’da F2 üzerinden açar; 59 klibi seçer, her rig için çizilmiş pikselleri ve beş bileşik sahneyi denetler.

## Sınırlar

Hikâye, savaş ve boss denetleyicilerine bağlama sonraki göreve ait. Marker’lar animasyon olayları olarak kullanılabilir. Görsel test örneklenmiş pozları ve editör akışını kapsar. Her animasyon karesi için birebir görüntü karşılaştırması yapılmadı. Kaynak README’de önerilen klipler arası crossfade bu entegrasyonun parçası değildir.
