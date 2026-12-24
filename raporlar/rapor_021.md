# Rapor 021 — Oyuncu HUD'u ve boss barı düzeltmesi

24 Aralık 2026.

## Görev
Rapor 017 ve 018'deki düzeltme: süslü kırmızı bar oyuncu HUD'unda da kullanılmıştı. Bu bar yalnız boss içindir ve ekranın üstünde sabit durmalıdır. Oyuncu HUD'u kullanıcının yeniden gönderdiği sol HUD görselinden kurulur.

## Yapılanlar
- Portre halkası, can ve mana barı çerçeveleri, dolumlar ve adrenalin göstergeleri `reference/ui/hud-player.png` görselinden kesildi.
- Süslü bar `reference/ui/boss-bar.png` olarak ayrıldı ve yalnız boss barında kullanılıyor.
- Boss barı ekranın en üstüne alındı; boss adı barın içinde. Boss'un üzerindeki dünya içi ad ve küçük can çubuğu kaldırıldı.

## Değişen dosyalar
`game/hud.js`, `game/bar.js`, `game/overlay.js`, `game/draw.js`, `tools/ui_assets.py`, `assets/ui/`, `reference/ui/`, `docs/UI.md`, `RAPOR.md`.

## Kararlar
- Barlar azami değerle uzamaya devam ediyor; uçlar sabit, yalnız raylar uzuyor.
- Faz taşıyan boss'ta dünya içi "ad · faz" yazısı da kalktı; boss barı yalnız adı gösteriyor.

## Sınırlamalar
- Boss ekran görüntüleri F2 ile çağrılan boss'la alındı; boss dövüşü elle baştan sona oynanmadı.
- Gerçek mobil cihaz sınanmadı; dar ekran tarayıcı boyutuyla denendi.

## Testler
`npm test` 75/75; `tests/browser.py`, `viewport.py`, `story_browser.py`, `editor_browser.py`, `enemy_browser.py` geçti. Ekran görüntüsü: 1280×720, 900×600, 390×844.
