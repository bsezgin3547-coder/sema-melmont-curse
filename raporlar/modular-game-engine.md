# Rapor — Modüler oyun motoru

Görev: bağımsız, veri odaklı 2.5D motor · Tarih: 2026-12-25 · Branch: `feat/modular-game-engine`

## Kısa kullanım rehberi
1. Geliştirme sürümünü aç. Ana menüde **Oyun yöneticisi**.
2. **Katalog indir**; bunu `docs/HIKAYE_YAZIM_REHBERI.md` ile birlikte bir yapay zekâ sohbetine ver, TXT hikâye iste.
3. **Yeni oyun oluştur** → ad, karakter, harita, mekanikler → TXT dosyalarını seç.
4. **Derle ve doğrula**; hata varsa mesajı sohbete geri ver.
5. **Kaydet ve baştan test et**. Yedek için **Dışa aktar**.

## 1–3. Mimari, oyun paketleri, ortak kütüphane
Kütüphane yerinde kaldı (`game/project.json`, `game/packs/`, `assets/`). Oyun, `game.json` manifesti ve hikâyeden oluşur; `engine/game.js` kütüphanenin kopyası üzerinde birleştirir, `overrides` yalnız o oyunu etkiler. İçerikler ID ile çağrılır (`boss.lacrimosa`, `ghoul.standard`, `s00.village`); `character.sema`, `map.`, `enemy.` önekleri de tanınır.

## 4–7. Yeni oyun, TXT yükleme, rehber, katalog
Yukarıdaki adımlar. Derleyici `engine/dsl/`, yerel ve deterministik; metin kod olarak çalıştırılmaz. Rehber `docs/HIKAYE_YAZIM_REHBERI.md`. Katalog kayıtlardan üretilir: yöneticide **Katalog indir** ya da `npm run catalog` (`docs/ICERIK_KATALOGU.txt`). Depodaki bir oyun için `game/games/<id>/` altına `game.json` ve TXT koyup `game/games/index.json` listesine ekle; yayın: `node tools/build.js --game=<id>`.

## 8. Yeni boss, düşman, harita
`game/packs/` altına paket ekle (`types`, `maps`, `rigs`, `clips`); katalog ve listeler kendiliğinden görür. Açıklama/durum `game/library.json`. Kendi davranış denetleyicisi olan boss için ayrıca: denetleyici kodu, arena haritasında `encounter`, `library.json` içinde `encounters` ve `encounterRigs`. Şu an `main.js` yalnız Lacrimosa denetleyicisini bağlar.

## 9. Yeni mekanik
`engine/features.js` listesine ekle, ilgili sistemde `has(data, "id")` ile kapat; hikâye komutu gerekiyorsa `engine/script.js` + `engine/dsl/syntax.js`.

## 10–11. Kayıt ve Melmont uyumluluğu
Melmont `ghost` anahtarını ve eski kayıtlarını korur; diğer oyunlar `ghost:<id>`. Okunamayan kayıt üzerine yazılmadan `.uyumsuz` anahtarına kopyalanır. Kayıtlı sahne değişmişse oyuncuya sorulur. Melmont'un birleşik verisi önceki yükleyiciyle alan alan aynıdır (testli); hikâye ve denge değiştirilmedi.

## 12. Tamamlanan / tamamlanmayan
Tamamlanan: oyun paketleri, mekanik anahtarları, TXT derleyici ve doğrulayıcı, JSON→TXT, rehber, katalog, oyun yöneticisi (oluştur, çoğalt, kaldır, dışa/içe aktar, sahneden test, kütüphane), editör eklemeleri, örnek oyun.

Tamamlanmayan:
- Tam paket (özel asset) dışa aktarma; yalnız hafif paket ve kapak görseli.
- UI teması seçimi, oyun başına ana menü görseli/videosu, yükleme ekranı ayarlarının yönetici arayüzü.
- Yerleşik oyunun ayarları doğrudan düzenlenmez; çoğaltılır.
- Yayın (production) sürümünde yönetici ve tarayıcıda üretilen oyunlar yoktur.
- Editörde düğüm grafiği yok.

## 13. Testler (gerçek sonuçlar)
- `npm test`: 98 geçti, 0 kaldı.
- `npm run build`, `npm run build:dev`: başarılı.
- `python3 tests/browser.py`: geçti (dev sunucu, dist, dist-dev).
- `python3 tests/lacrimosa_combat_browser.py http://127.0.0.1:4173`: geçti.
- `python3 tests/manager_browser.py`: geçti (iki oyun, TXT'den oyun, yenileme, bozuk TXT, dışa/içe aktarma, kaldırma, çoğaltma, sahneden açma, editör).
- Elle oynanış, savaş dengesi ve gamepad ile yönetici kullanımı **denenmedi**.

## 14. Bilinen sorunlar
- Yeni oyunlar Melmont'un ana menü videosunu, müzik atamalarını ve arayüz görsellerini kullanır.
- Ortak haritalardaki NPC'ler Melmont repliklerini söyler; hikâye aynı düğüm kimliğini yeniden tanımlayarak değiştirebilir.
- Bazı ortak kapılar bayrak ister (katalogda "koşullu"); o kapıdan geçilecekse hikâye bayrağı kurmalıdır.
- Lacrimosa arenasının kapısından çıkılırsa savaş baştan başlar.
- Katalogda "geçici" görünen boss ve NPC'ler kutu görseli ve temel davranışla oynar.
- TXT'ye aktarmada yorumlar ve biçim korunmaz.
- TXT oyunlarında yalnız erişilebilen görseller yüklenir; F2 ile elle çağrılan başka içerik kutu görünebilir.

## 15. Senin yapman gerekenler
PR'ı inceleyip CI sonucuna bakmak, korumalı dev sürümünde oynayarak denemek, onaylarsan birleştirmek.

## 16. Talimat dışı eklemeler
Kayıtlı sahne değişince sorma, okunamayan kaydı kenara alma, `tests/manager_browser.py` ve CI adımı: veri kaybını ve gerilemeyi önlemek için. `@sayi`, `@esya`, `yenilirsen` dalı görev metnindeki istekleri karşılamak için eklendi.

## 17. Sonraki iyileştirmeler
Oyun başına menü teması, tam paket, tarayıcı oyununu depoya alma aracı, boss denetleyicileri için kayıt tablosu.

## Değişen ana dosyalar
`engine/{game,features,store,catalog}.js`, `engine/dsl/`, `engine/{script,condition,story,save,combat,rpg,validate,world}.js`, `game/{games,menus,hud,dialogue,growth,overlay,draw,soundtrack,loading,lacrimosa-combat}.js`, `game/{project,library}.json`, `game/games/`, `editor/{manager,story,driver}.js`, `main.js`, `style.css`, `tools/`, `tests/`.
