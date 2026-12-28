# Petyr Daelish: savaş ve iki hikâye karşılaşması

- Görev: `gorevler/daelish-combat-story.md` ve sağ kol / zincirli gürz düzeltme isteği
- Tarih: 2026-12-28
- Branch: `claude/daelish-combat-story`

## Yapılanlar

- **Controller:** `game/daelish-combat.js`. Saldırılar hazırlık, temas ve recovery zamanlarıyla yürür; yakalama yalnız gerçek temasta tutar. Girdi okunmaz.
- **İlk karşılaşma (`s05.fight`):** faz I ve sınırlı faz II, yalnız Doctor, Cadılar, General ve Lacrimosa güçleri. `$daelishThreshold` (%50) altına inince veya Sema yenilince biter. Ölüm, ödül ve öldürme olayı yok.
- **Final (`s09.fight`):** üç faz (%100–60, %60–20, %20–0), yedi ruh yeteneği, ruh emme (yeterli hasarla kesilir), Sonsuz Açlık ultimate'i. Büyük hasar faz eşiğini atlamaz. Yenilince mevcut sinematik ve `s09.choice` akışı devam eder; ödül bir kez verilir.
- **F2 → "Petyr Daelish savaş testi":** iki savaşı başlat/sıfırla, HP, faz, faz geçişi, AI aç/kapat, saldırı seçimi, hitbox/anchor görünümü, temel denge alanları.
- **Sağ kol:** idle ve yürüyüşte elin/kılıcın tek karede yaklaşık 58° dönmesi ve bileğin kırılması giderildi. Idle, walk ve combat_idle'da kare başına en büyük adım yaklaşık 4° veya altında. Hızlı saldırılarda ön kol adımı 107°'ye kadar çıkabiliyor.
- **Zincirli gürz:** salınım sönümlendi, gürz başının aniden dönmesi engellendi, zincir %25 uzatıldı. Uzatma `petyr_daelish.glb` içindeki zincir geometrisini değiştirir. Görev "model değiştirme" diyor; bu değişiklik kullanıcının açık isteğiyle yapıldı. Dokular değişmedi.

## Değişen dosyalar

- Yeni: `game/daelish-combat.js`, `game/daelish-effects.js`, `game/packs/daelish-arena.json`, `editor/daelish-combat.js`, `tests/daelish-combat.test.js`
- Rig: `assets/models/petyr_daelish.glb`, `tools/daelish/{solve,rig,clips}.py`
- Ortak dosyalar (paralel boss görevleriyle çakışabilir): `game/draw.js` (tek satır, encounter `drawHud` çağrısı), `game/bosses/index.js`, `editor/panel.js`, `game/library.json`, `docs/ASSET_SPEC.md`
- Hikâye: `game/packs/story.ch05.json`, `game/packs/story.ch09.json`, `tests/story_flow.test.js`
- `engine/` değişmedi.

## Kararlar

- Hikâyedeki `spawn` + `waitKill` adımları `music` + `encounter` oldu. Adım sayısı korunduğu için eski kayıtların adım numarası kaymaz (eski kayıt yükleme ayrıca test edilmedi).
- `story_flow` içindeki `s09.fight` döngü testi yeni `daelish-combat` testine taşındı.
- Kemik uzanımı uzak mesafeye yetmediği için uzun menzilli gürzde görünür bir büyü zinciri çizilir.
- Ruh yetenekleri yeni boss spawn etmez; basit canvas efektleridir.
- Tüm denge değerleri geçicidir ve arena paketindedir.

## Eksikler

- Daelish/Arnin portreleri ve `cine.*` görselleri yok; mevcut hikâye akışı kullanıldı.
- Ses dosyası üretilmedi. Savaş replikleri için `vo.daelish.{start,taunt,power,hunger,why,ultimate,defeat}` kimlikleri, Türkçe altyazı ve `textJa` hazır. Replikler diyalog düğümü değil, arena paketindedir; düğüm tabanlı ses aracı bunları görmeyebilir.
- Model yüklenemezse savaş başlamaz ve ekran yükleme durumunda kalır.

## Testler

| Komut / kontrol | Sonuç |
|---|---|
| `npm test` | 159/159 geçti |
| `npm run build` | geçti (396 manifest girdisi) |
| Headless Chrome (SwiftShader), F2 | ilk ve final savaş açıldı; seçili saldırılar, faz geçişi, hitbox görünümü çalıştı; sayfa hatası görülmedi |

Çalıştırılmadı: `tests/*_browser.py`, hikâyeyi baştan oynayarak iki karşılaşma, denge ve oynanış testi, gerçek GPU ve mobil.
