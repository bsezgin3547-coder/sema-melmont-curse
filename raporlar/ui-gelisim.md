# ui-gelisim — UI Aşama 4: perk ağacı ve ruh çarkı

24 Aralık 2026.

## Yapılanlar
Solda dinamik perk ağacı (dört çerçeve durumu, aktif/pasif bağlantı), sağda yarım ruh çarkı (yuva dilimleri, kilitler, pozitif/negatif işaretleri, dönüş animasyonu). Dilim görseli kenar kalınlığı korunarak 180/7 dereceye uyarlandı.

## Değişen dosyalar
`game/growth.js` (yeni), `game/menus.js`, `style.css`, `tools/ui_assets.py`, `assets/ui/`, `tests/growth.test.js`, `docs/UI.md`.

## Sınırlamalar
- Perk ikonu görseli yok; adın baş harfi gösteriliyor.
- Gamepad gezinmesi sıralıdır (yönlü ağaç gezinmesi yok).
- Negatif statlar mevcut mekanikteki gibi ayrı yuvalardadır ve kilitlenemez.

## Testler
Güncel main ile birleştirdikten sonra: `npm test` 75/75; `tests/browser.py`, `viewport.py`, `story_browser.py`, `editor_browser.py`, `enemy_browser.py` geçti. Birleştirmeden önce taklit gamepad ile perk alma, çevirme ve kapatma denendi (fiziksel cihaz sınanmadı).

24 Aralık 2026, main eşitlemesi (PR #8, #13, yeni AGENTS.md): `npm test`, `npm run build`, `build:dev`, `tests/browser.py` bir kez çalıştırıldı ve geçti; diğer tarayıcı testleri yeniden çalıştırılmadı.
