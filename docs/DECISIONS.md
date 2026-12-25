# Mimari kararlar

| Karar | Gerekçe ve sonuç |
| --- | --- |
| JavaScript ES Modules, Canvas 2D ve native Gamepad API ile başla | Tarayıcı yeterliyken bağımlılık yükünü düşük tutar. TypeScript, React, Unity ve büyük framework zorunluluğu yok. Vite isteğe bağlı. WebGL, Phaser veya başka bir kütüphane somut ihtiyaç ve izole adaptör gerektirir. |
| Motor içerik kimliklerini dışarıdan alır | Aynı sistemler farklı oyunlara taşınabilir. Yeni içerik mevcut davranışlar içinde veriyle eklenir. |
| Mekanik başına tek durum sahibi | AI, animasyon ve giriş komut üretir. Kaynak ve hasar değişimleri aynı adımda iki kez uygulanmaz. |
| Sabit adım ve bağımsız poz örnekleme | Kare hızı olay sayısını belirlemez. İlk deneme için 1/60 saniye ayarlanabilir. Hızlı gövdeler yine taranır. |
| Görsel, gövde ve savaş hacimleri ayrı | Rig veya sprite değişimi oynanış geometrisini bozmaz. Eksik medya ile test yapılabilir. |
| Sürümlü veri ve üretilen manifest | Tarayıcı dizin listelemesine ihtiyaç kalmaz. Editör ve yükleyici aynı doğrulama kurallarını paylaşır. |
| Geliştirme araçları ve ses üretimi ayrı | Dağıtım çevrimdışı hazır ses oynatabilir. Anahtar sunucuda kalır. Denemeler proje verisini kendiliğinden değiştirmez. |
| Eski biçimler için dönüştürme sınırı | Gerçek örnekler olmadan alan eşlemeleri varsayılmaz. Çalışma zamanı eski araçlara bağlanmaz. |

Çark maliyeti ve süre varsayımları [oyun tasarımında](GAME_DESIGN.md) tutulur. Bunlar yapılandırılabilir. Karar değiştiğinde gerekçeyi ve etkilenen kabul senaryosunu birlikte güncelle.
## Görev 02

- İçerik tek sürümlü JSON paketi halinde yüklenir. Harita ve anlatı bağlantıları aynı doğrulama adımında denetlenir. Kayıt başına ayrı dosya keşfi sonraki bir genişletmedir.
- Node yerleşik HTTP, dosya ve test modülleri yeterli oldu. Playwright yalnızca bağımsız tarayıcı testi içindir.
- Çark bedeli kilit sayısına göre doğrusal artar ve yukarı yuvarlanır. Soul Water aktif simülasyon zamanında azalır. Yeni iksir süreyi yenisiyle değiştirir. Bunlar sandbox varsayımlarıdır.
- Ses sağlayıcısı aktarım işlevini dışarıdan alır. Yerel HTTP sunucusu yalnız mock sağlayıcıyı kurar. Böylece bir anahtar ortamda mevcut olsa bile test çalıştırmak ücretli bir çağrı başlatmaz.

## Görev 007

- Eski rig paketleri kare kare `baked` poz yerine sadeleştirilmiş anahtar karelerle saklanır. Aynı veri proje dosyasını onlarca MB büyütürdü. Konum sadeleştirme toleransı 0,02 birimdir.
- Rig düşmanlarının davranışı `engine/actor.js` içindedir. `brain` taşımayan düşmanlar mevcut davranışı korur.

## Görev 008

- Hikâye, sahne başına düz komut listesidir; ayrı bir betik dili veya ikinci bir paket yükleyici eklenmedi. Konum `{scene, step}` olduğu için bekleme sırasında alınan kayıt aynı yerden sürer.
- Altın ve ruh puanı ayrı kaynaktır. Ödül, ücret ve eşikler `story.core.json` `values` içindedir ve F2'den değiştirilebilir.
- Finalde ilk iki seçenek iyi sona, üçüncüsü kötü sona bağlanır.
- Kayıt sürümü 2'ye çıktı; sürüm 1 kayıtlar okunur.

## Oyun paketleri ve TXT hikâye

- Dosyalar taşınmadı. Ortak kütüphane `game/project.json` + `game/packs/`; oyun = manifest (`game/games/<id>/game.json`) + hikâye. `engine/game.js` her oyunu kütüphanenin kopyası üzerinde birleştirir.
- Melmont `story.source: "packs"` kullanır; esas kaynağı JSON paketleridir. `"txt"` oyunlarda esas kaynak TXT'dir, derlenmiş JSON saklanmaz.
- TXT oyununda kütüphanenin hikâyesi (sahneler, görevler) çıkarılır; kütüphane NPC'lerinin konuşabilmesi için onların replikleri kalır.
- Kayıt anahtarı: Melmont eski `ghost` anahtarını korur, diğerleri `ghost:<id>`. Kayıt sürümü 2 kaldı; `game`, `scene`, `vars` alanları isteğe bağlı eklendi, eski kayıtlar açılır. Eski motor yeni alanları yok sayar.
- Tarayıcıda üretilen oyunlar IndexedDB'de tutulur ve yalnız geliştirme build'inde oynanır. Yeni bağımlılık yok.
- Yeni oyun ortak kütüphanenin mekânını ve karakterlerini alır, eski hikâyesini almaz (NPC sözü, kapı koşulu, koşullu eşya, ipucu). Melmont kendi JSON paketlerinden aynen çalışır.
- Boss denetleyicileri `engine/encounters.js` kayıt tablosunda; `engine/` oyun koduna bağlanmaz, kayıt `game/bosses/index.js` içindedir.
- Oyuna özel dosyalar `engine/url.js` adres tablosuyla yüklenir; tarayıcı oyunlarında blob adresi kullanılır. Yeni bağımlılık yok.
- `npm run add-game` paketi doğrulamadan depoya hiçbir şey yazmaz.

## Three.js ile 3D karakterler (rig3d)

- İhtiyaç: GLB iskelet animasyonunu canlı göstermek. Three.js r188 (MIT) `engine/vendor/three/` içinde sabit sürümle durur; npm bağımlılığı ve build adımı eklenmedi.
- Adaptör sınırı: yalnız `engine/rig3d-view.js` Three.js içe aktarır ve ilk 3D karakterde dinamik yüklenir. `engine/rig3d.js` saat, event, harman ve anchor durumunu düz veri olarak tutar.
- Ortak tek WebGL tuvaline her karakter ayrı çizilir ve 2D sahneye kendi sırasında kopyalanır. Çizim sırası korunur; fizik, kamera ve savaş motorda kalır.
- Kayıt biçimi değişmedi.
