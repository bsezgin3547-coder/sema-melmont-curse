# ui-hud — UI Aşama 1: assetler ve ana HUD

24 Aralık 2026. Görev: UI / HUD entegrasyonu (sohbetten verildi).

## Yapılanlar
- Altı kaynak sayfa `reference/ui/` altına alındı, `tools/ui_assets.py` ile şeffaf parçalara kesildi (`assets/ui/`).
- Yeni HUD: maskeli/maskesiz portre, uzayabilen can ve yeşil bar, canlı dolum ve iz, dört adrenalin göstergesi, üç hızlı yuva, ruh (ve varsa altın) göstergesi.

## Değişen dosyalar
`game/hud.js`, `game/bar.js` (yeni), `game/draw.js`, `assets/ui/`, `reference/ui/`, `tools/ui_assets.py`, `tests/hud.test.js`, `docs/UI.md`.

## Kararlar
- Oyuncu HUD'u sol HUD görselinden (`reference/ui/hud-player.png`) kurulur; süslü kırmızı bar (`boss-bar.png`) yalnız boss içindir.
- Yeşil bar manaya bağlı; adrenalin ve yağ boş gösteriliyor; yeni mekanik veya tuş eklenmedi.

## Sınırlamalar
- Can ve mana azami değerini artıran mekanik yok; uzama yalnız birim testle sınandı.
- PR #8 birleştikten sonra güncel main alındı: hikâye hedefi satırı ve altın göstergesi `game/hud.js` içine taşındı.
- Fiziksel gamepad, mobil cihaz, Safari ve Firefox sınanmadı.

## Testler
- `npm test`: main ile birleştirmeden sonra tamamı geçti.
- `npm run build`, `npm run build:dev`: başarılı.
- `tests/browser.py`, `tests/viewport.py` (DPR 1, 2): geçti.
- Ekran görüntüsü kontrolü: 1280×720, 900×600, 390×844.
- Güncel main (PR #8, #13) ile eşitleme: `npm test`, `npm run build`, `build:dev` geçti; `tests/browser.py` geçti.
