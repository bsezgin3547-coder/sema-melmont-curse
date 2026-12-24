# Rapor 018 — UI Aşama 2: menü, eşya yuvaları, boss barı, bildirimler

24 Aralık 2026.

## Yapılanlar
- Panel, buton (normal, seçili, devre dışı), ayırıcı ve seçim oku menülere bağlandı; dünya arkada görünüyor.
- Stoğu biten eşya, alınamayan perk ve karşılanamayan çevirme devre dışı görünüyor; gamepad gezinmesi bunları atlıyor.
- Boss barı, görev bildirimi, etkileşim tuşu çerçevesi (klavye ve gamepad adları), buff/debuff satırı.

## Değişen dosyalar
`game/overlay.js`, `game/keys.js` (yeni), `game/draw.js`, `game/menus.js`, `style.css`, `tests/overlay.test.js`, `docs/UI.md`, `RAPOR.md`.

## Kararlar ve sınırlamalar
- Bildirim ve tuş çerçevesi için ayrı görsel olmadığından isim plakası ve eşya yuvası kullanıldı.
- Boss barı sandbox boss'unda "Boss" yazar (adı yok). Ayrı bir savaş durumu olmadığı için savaş, boss'un fark mesafesiyle belirlenir.
- PR #8 birleştikten sonra güncel main alındı; başlık ekranı temalandı ve çakışmalar çözüldü.
- Fiziksel gamepad sınanmadı.

## Testler
- `npm test`: main ile birleştirmeden sonra tamamı geçti. `tests/browser.py`, `tests/viewport.py`: geçti.
- Ekran görüntüsü: çanta, duraklatma (390×844), boss savaşı, görev bildirimi, etkileşim, F2.
