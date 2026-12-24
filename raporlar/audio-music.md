# Müzik sistemi ve F2 Müzik sekmesi

Tarih: 2026-12-24 · Branch: `audio/music-system`

## Yapılanlar
- `assets/audio/music/` altında yedi klasör. MP3/OGG/WAV dosyaları manifest'e otomatik girer; dosya adı serbest.
- `engine/music.js` (oynatıcı, crossfade, autoplay), `game/soundtrack.js` (öncelik), `game/music.json` (atamalar), `editor/music.js` (F2 → Müzik).
- Değişen: `main.js` (eski `soundtrack()` kaldırıldı), `game/menus.js`, `editor/panel.js`, `tools/manifest.js`, `tools/server.js` (OGG, serbest dosya adı, ileri/geri sarma için Range), `docs/ASSET_SPEC.md`, `tests/music.test.js`.

## Kararlar
- Klasörler yalnız düzen içindir; atama F2'den yapılır ve dışa aktarılan `music.json`, `game/music.json` olarak yüklenince kalıcı olur.
- Ataması olmayan alan bir alttaki önceliğe düşer. Ana menü yalnız kendi müziğini çalar.
- Bir alandaki birden fazla parça sırayla çalar. Döngü kapalıysa liste bir kez çalar.
- Combat/boss müziği düşman menzilden çıktıktan 3 sn sonra biter (ayarlanabilir sabit: `HOLD`). Menzil: düşmanın görüşü (yoksa 500), dikeyde 250.
- Mevcut `music` kimlikleri (harita ve hikâye komutu) yalnız atama yoksa ve aynı adlı ses dosyası `assets/` içinde (müzik klasörü dışında) varsa çalar.
- Ses seviyesi, ayarlar menüsündeki `main × music` ile çarpılır.
- F2 ön dinlemesi panel kapanınca biter.

## Testler
- `node --test tests/music.test.js`: 2/2 geçti.
- Kısa Chromium denemesi (geçici WAV): dinle, ileri sar, atama, dışa aktarma çalıştı; sayfa hatası yok.
- `npm test`: 79/79 geçti.
- `npm run build`: başarılı.

## Çalıştırılmayan / eksik
- `build:dev`, `tests/browser.py` (CI'a bırakıldı); gerçek MP3/OGG ile dinleme ve farklı tarayıcılar denenmedi.
- Yalnız gamepad girişi tarayıcı autoplay kilidini açmayabilir; bir tık veya tuş gerekir.
- `npm run dev` dışındaki basit statik sunucular (ör. `python -m http.server`) ileri/geri sarmayı desteklemeyebilir.
- Ses efektleri ve seslendirme kapsam dışı.
