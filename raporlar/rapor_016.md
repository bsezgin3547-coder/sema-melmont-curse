# Görev 016 — Beşinci bölüm başlığı ve eksik satır listesi (PR #8)

24 Aralık 2026. 015 numarası açık PR #13'te kullanılıyor.

## Yapılanlar

- Beşinci bölümün başlığı "05 — Oburluk" yerine "05 — İhanet" oldu (`game/packs/story.ch05.json`). Kötü sonun adı "Oburluk" olarak kaldı.
- Senaryoda eksik satırlar [ayrı listede](../docs/EKSIK_SENARYO_SATIRLARI.md) toplandı. Yeni diyalog yazılmadı.
- Asset listesi yeniden üretildi.
- Boss mekanikleri, ikinci fazlar, geçici assetler ve UI PR'ları değiştirilmedi.

## Testler

`npm test` 63/63; `npm run build`, `build:dev`, `build:cloudflare` başarılı. Chromium: `browser.py`, `viewport.py`, `editor_browser.py`, `enemy_browser.py`, `story_browser.py` geçti (hikâye testinde dövüşlerin çoğu F2 araçlarıyla).

## Açık konular

- Birleştirme sırası: #8, #13, ardından UI PR'ları.
- İnsan eliyle tam oynanış yapılmadı.
