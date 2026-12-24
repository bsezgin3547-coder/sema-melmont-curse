# Rapor 019 — UI Aşama 3: diyalog arayüzü

24 Aralık 2026.

## Yapılanlar
Panel, isim plakası, cevaplar, devam işareti ve panelin arkasından yükselen portreler. Hikâye motoru ve diyalog verisi değişmedi.

## Değişen dosyalar
`game/dialogue.js` (yeni), `game/menus.js`, `style.css`, `tests/dialogue.test.js`, `docs/UI.md`, `RAPOR.md`.

## Sınırlamalar
- Yalnız Sema portresi var; diğer konuşmacılar adlı yer tutucu gösteriyor.
- PR #8 birleştikten sonra güncel main alındı: `portrait`, `side`, `facing`, `proceed`, `{name}` ve etkileşim tuşuyla ilerleme `game/dialogue.js` içine taşındı.
- Fiziksel gamepad sınanmadı.

## Testler
main ile birleştirmeden sonra `npm test` tamamı ve `tests/browser.py`, `tests/viewport.py` geçti. Ekran görüntüsü: 1280×720, 900×600, 390×844.
