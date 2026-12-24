# Rapor 013 — UI Aşama 3: diyalog arayüzü

24 Aralık 2026.

## Yapılanlar
Panel, isim plakası, cevaplar, devam işareti ve panelin arkasından yükselen portreler. Hikâye motoru ve diyalog verisi değişmedi.

## Değişen dosyalar
`game/dialogue.js` (yeni), `game/menus.js`, `style.css`, `tests/dialogue.test.js`, `docs/UI.md`, `RAPOR.md`.

## Sınırlamalar
- Yalnız Sema'nın portresi var; diğer konuşmacılar `dummy` yer tutucusunu gösteriyor.
- PR #8 diyalog akışını değiştiriyor (`portrait`, `side`, `facing`, `proceed`, `{name}`). Birleştirirken bu alanlar ve çağrılar `game/dialogue.js` içine taşınmalı; kahraman adı karşılaştırması seçilen ada (Sema/Sera) göre yapılmalı.
- Fiziksel gamepad sınanmadı.

## Testler
`npm test` 47/47; `tests/browser.py`, `tests/viewport.py` geçti. Ekran görüntüsü: 1280×720, 900×600, 390×844.
