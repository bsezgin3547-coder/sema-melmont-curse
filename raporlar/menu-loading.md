# Ana menü videosu ve yükleme ekranları

Tarih: 2026-12-25 · Branch: `ui/menu-loading`

## Yapılanlar
- `assets/ui/menu/` ve `assets/ui/loading/` klasörleri (yalnız `.gitkeep`; medya kullanıcıdan gelecek).
- Ana menü: tam ekran video arka planı (ileri-geri döngü, ses ayrı ve ileri yönde), solda yarı saydam alanda çerçevesiz seçenekler.
- Yükleme ekranı ve F2 → Yükleme Ekranları sekmesi, `game/loading.json`.

## Değişen dosyalar
- Yeni: `engine/loading.js`, `engine/url.js`, `game/loading.js`, `game/loading.json`, `game/menuvideo.js`, `editor/loading.js`, `tests/loading.test.js`, iki `.gitkeep`.
- Ortak/mevcut: `main.js`, `game/menus.js`, `game/dialogue.js` (yükleme sırasında etkileşim tuşu kapalı), `editor/panel.js`, `style.css`, `tools/manifest.js`, `tools/server.js`, `docs/ASSET_SPEC.md`.

## Kararlar
- Bölge, harita kimliğinin noktadan önceki kısmıdır (`s01`, `s02` …). Yükleme ekranı bölge değişiminde, araba yolculuğunun sonunda, yeni oyunda ve kayıt yüklemede çıkar. Aynı bölge içindeki kapılarda ve noktasız sandbox kapılarında çıkmaz.
- Görsel sırası: harita ataması, bölge ataması, genel havuz. Havuz da boşsa klasördeki tüm görseller kullanılır; böylece yalnız dosya yüklemek yeterlidir.
- Süre, görsel göründükten sonra sayılır (varsayılan 1,5 sn). Görsel 10 sn içinde gelmezse oyun devam eder. Ekran açıkken oyun durur.
- Video bir kez bütün olarak indirilir; geri yön `currentTime` atlamalarıyla oynatılır. Video sesi `main × ambient` seviyesini kullanır.

## Video dosyası için not
- Geri oynatmanın akıcılığı videonun anahtar kare sıklığına bağlıdır; seyrek anahtar karede takılabilir. Öneri: `ffmpeg -i kaynak.mp4 -c:v libx264 -g 5 -crf 23 -pix_fmt yuv420p -c:a aac -movflags +faststart menu_video.mp4`.
- Cloudflare statik dosya sınırı dosya başına 25 MiB'dir.

## Testler
- `npm test`: 81/81 geçti.
- `npm run build`: başarılı.
- Kısa Chromium denemesi (geçici 2 sn VP9/Opus `.mp4` ve geçici PNG, sonra silindi): video ileri-geri döndü, yeni oyunda video kalktı ve yükleme ekranı çıkıp kapandı, F2 sekmesi görseli listeledi, sayfa hatası yok.

## Test edilmeyenler
- Gerçek `menu_video.mp4` (H.264), geri oynatma akıcılığı, video sesinin duyulması ve tarayıcı autoplay davranışı.
- Safari, mobil, fiziksel gamepad, Cloudflare dağıtımı, yeni menü görünümünün göz kontrolü.
- F2 atama, silme ve JSON içe/dışa aktarma tarayıcıda denenmedi.
- `build:dev` ve `tests/browser.py` CI'a bırakıldı.
