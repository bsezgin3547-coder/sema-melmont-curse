# Motor geliştirme durumu

Son güncelleme: 2026-12-26 · Branch: `feat/modular-game-engine`

## Tamamlanan aşamalar
1. Oyun paketi: `game/games/<id>/game.json`, `engine/game.js`, oyun başına kayıt.
2. Ortak kütüphane: mevcut `game/project.json` + `game/packs/` yerinde; üst bilgi `game/library.json`; mekanik anahtarları `engine/features.js`.
3. Karakter: oyuncu tipi, ayarları, portreleri ve canı veriden.
4. TXT dili: `engine/dsl/` (derleyici, doğrulayıcı, JSON→TXT).
5. Rehber ve katalog: `docs/HIKAYE_YAZIM_REHBERI.md`, `npm run catalog`.
6. Oyun yöneticisi (geliştirme build'i): `editor/manager.js`.
7. Editör: sahne ekle/sil/taşı, listeden içerik seçimi, TXT indir/kaydet.
8. Kayıt ayrımı, güncellenen sahne uyarısı, hafif paket içe/dışa aktarma.
9. Mevcut hikâye TXT'ye kayıpsız aktarılıp geri derleniyor (testle). Esas kaynak hâlâ JSON paketleri.
10. Örnek oyun: `game/games/kuzey-nobeti/`. Rapor: `raporlar/modular-game-engine.md`.
11. Boss denetleyici kaydı: `engine/encounters.js`, `game/bosses/index.js`.
12. Yeni oyunlarda NPC ve ortak harita izolasyonu; TXT komutları `@npc-diyalog`, `@kapi`, `@harita-bos`.
13. Oyun başına menü görseli/videosu, tema, müzik, yükleme ekranı ve özel dosyalar (`engine/assets.js`, `game/look.js`).
14. Tam paket içe/dışa aktarma (`game/package.js`) ve `npm run add-game`.

## Devam eden aşama
Yok. Kullanıcı oynanış testi ve PR incelemesi bekleniyor.

## Kalan işler
İstenen altı madde tamamlandı. Açık sınırlar rapor madde 14'te.

## Mimari kararlar
`docs/DECISIONS.md` sonundaki "Oyun paketleri ve TXT hikâye" bölümü.

## Bilinen hatalar ve sınırlar
`raporlar/modular-game-engine.md` madde 14.

## Sonraki oturumda ilk iş
Kullanıcının oynanış geri bildirimini işlemek.
