# Görev 014 — Hikâye dalını güncel `main` ile uyumlu hale getirme (PR #8)

24 Aralık 2026. 011–013 numaraları açık arayüz PR'larında kullanıldığı için bu rapor 014.

## Yapılanlar

- PR #4 ve #9 sonrası `main` hikâye dalına alındı. Çakışmalar `main.js`, `tests/browser.py` ve `RAPOR.md` dosyalarındaydı. PR #4'ün F2 yükleme sırası, gamepad hata yakalaması, statik paket ve tarayıcı testleri korundu.
- [PR 8 denetimindeki](../incelemeler/pr_008.md) bulgular:
  - Koşul ağaçları (sahne adımı, düğüm, seçenek, görev aşaması, kapı, sahne nesnesi) artık yükleme ve içe aktarmada doğrulanıyor (`engine/validate.js`).
  - Kayıttaki hikâye düşmanı satırlarında koordinat, etiket ve can türü denetleniyor.
  - Hikâye boss'unun hasarı kayıtta korunuyor. Ölünce karşılaşma yine tam canla başlıyor (`engine/save.js`).
  - Gamepad bulgusu birleştirmeyle giderildi.
- `tests/enemy_browser.py` başlık ekranı yüzünden `?sandbox` adresini kullanıyor.

## Testler

- `npm test`: 63/63 (üç yeni gerileme testi dahil).
- `npm run build`, `build:dev`, `build:cloudflare`: başarılı.
- Chromium: `browser.py`, `viewport.py`, `editor_browser.py`, `enemy_browser.py` geçti. `story_browser.py`: geçti (dövüşlerin çoğu F2 araçlarıyla).
- İnsan eliyle oynanış ve Cloudflare canlı yayını doğrulanmadı.

## Açık konular

- Düşman test alanına artık `?sandbox` adresinden girilir.
- PR #10–#12 `game/draw.js`, `game/menus.js` ve `style.css` dosyalarına dokunuyor. Bu dalla yeniden çakışma beklenir; iki arayüz birlikte sınanmalı.
