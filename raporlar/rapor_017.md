# Görev 017 — Ghoul boyutu dalını güncel `main` ile eşitleme (PR #13)

24 Aralık 2026.

## Yapılanlar

- PR #8 sonrası `main` dala alındı. Çakışma yalnız `RAPOR.md` son rapor bağlantısındaydı; iki çalışmanın durum maddeleri korundu.
- [Görev 015](rapor_015.md) ghoul boyutları ve [Görev 016](rapor_016.md) hikâye güncellemesi geçerli.
- Hikâye motorunda ve arayüz dosyalarında yeni değişiklik yapılmadı. PR'ın `validate.js` ve `draw.js` içindeki `size` değişiklikleri otomatik birleşti.

## Testler

`npm test` 65/65; `npm run build`, `build:dev`, `build:cloudflare` başarılı. Chromium: `browser.py`, `viewport.py`, `editor_browser.py`, `enemy_browser.py`, `story_browser.py` geçti (hikâye testinde dövüşlerin çoğu F2 araçlarıyla).

## Açık konular

- Büyük ghoul dengesi insan eliyle sınanmadı.
- Birleştirmeyi GPT yapacak; sıradaki iş UI PR'ları.
