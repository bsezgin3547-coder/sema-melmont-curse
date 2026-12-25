# Rapor — Modüler oyun motoru

Görev: bağımsız, veri odaklı 2.5D motor · Tarih: 2026-12-25 / 26 · Branch: `feat/modular-game-engine`

## Kısa kullanım rehberi
1. Geliştirme sürümünü aç. Ana menüde **Oyun yöneticisi**.
2. **Katalog indir**; bunu `docs/HIKAYE_YAZIM_REHBERI.md` ile birlikte bir yapay zekâ sohbetine ver, TXT hikâye iste.
3. **Yeni oyun oluştur** → ad, karakter, harita, mekanikler → TXT dosyalarını seç.
4. **Derle ve doğrula**; hata varsa mesajı sohbete geri ver.
5. **Kaydet ve baştan test et**. Yedek için **Dışa aktar (tam paket)**.
6. Görünüm: aynı formda menü arka planı/videosu, renkler, müzikler ve **Özel dosyalar** (`ui-panel.png` gibi bir ad ortak görselin yerine geçer).
7. Yayınlamak: `npm run add-game -- paket.oyun.json`, sonra `npm run build -- --game=<id>`.

## 1–3. Mimari, oyun paketleri, ortak kütüphane
Kütüphane yerinde kaldı (`game/project.json`, `game/packs/`, `assets/`). Oyun, `game.json` manifesti ve hikâyeden oluşur; `engine/game.js` kütüphanenin kopyası üzerinde birleştirir, `overrides` yalnız o oyunu etkiler. İçerikler ID ile çağrılır (`boss.lacrimosa`, `ghoul.standard`, `s00.village`); `character.sema`, `map.`, `enemy.` önekleri de tanınır.

## 4–7. Yeni oyun, TXT yükleme, rehber, katalog
Yukarıdaki adımlar. Derleyici `engine/dsl/`, yerel ve deterministik; metin kod olarak çalıştırılmaz. Rehber `docs/HIKAYE_YAZIM_REHBERI.md`. Katalog kayıtlardan üretilir: yöneticide **Katalog indir** ya da `npm run catalog` (`docs/ICERIK_KATALOGU.txt`). Depodaki bir oyun için `game/games/<id>/` altına `game.json` ve TXT koyup `game/games/index.json` listesine ekle; yayın: `node tools/build.js --game=<id>`.

## 8. Yeni boss, düşman, harita
`game/packs/` altına paket ekle (`types`, `maps`, `rigs`, `clips`); katalog ve listeler kendiliğinden görür. Açıklama/durum `game/library.json`. Kendi davranışı olan boss için: denetleyici kodu, `game/bosses/index.js` içine bir satır `register`, arena haritasında `encounter: { controller, boss, rigs }`. `main.js` değişmez.

## 9. Yeni mekanik
`engine/features.js` listesine ekle, ilgili sistemde `has(data, "id")` ile kapat; hikâye komutu gerekiyorsa `engine/script.js` + `engine/dsl/syntax.js`.

## 10–11. Kayıt ve Melmont uyumluluğu
Melmont `ghost` anahtarını ve eski kayıtlarını korur; diğer oyunlar `ghost:<id>`. Okunamayan kayıt üzerine yazılmadan `.uyumsuz` anahtarına kopyalanır. Kayıtlı sahne değişmişse oyuncuya sorulur. Melmont'un birleşik verisi önceki yükleyiciyle alan alan aynıdır (testli); hikâye ve denge değiştirilmedi.

## 12. Tamamlanan / tamamlanmayan
Tamamlanan: oyun paketleri, mekanik anahtarları, TXT derleyici ve doğrulayıcı, JSON→TXT, rehber, katalog, oyun yöneticisi, editör eklemeleri, örnek oyun; oyuna özel menü/tema/müzik/yükleme ekranı; NPC ve ortak harita izolasyonu; boss denetleyici kaydı; tam paket; depoya ekleme aracı.

Tamamlanmayan:
- Yayın sürümünde yönetici ve tarayıcıda üretilen oyunlar yoktur (`add-game` ile depoya alınır).
- Yönetici formunda yükleme ekranı süresi ayarı yok (`game.json` `loading.seconds`); yüklenen yükleme görselleri kendiliğinden kullanılır.
- Editörde düğüm grafiği yok; yerleşik oyun doğrudan değil, kopyası düzenlenir.

## 13. Testler (gerçek sonuçlar)
- `npm test`: 101 geçti, 0 kaldı.
- `npm run build`, `npm run build:dev`: başarılı.
- `python3 tests/browser.py`, `tests/lacrimosa_combat_browser.py`: geçti.
- `python3 tests/manager_browser.py`: geçti (özel görsel, tema ve tam paket adımları dahil).
- `add-game` → `build --game` → statik sunucudan açma ve oynama: bir kez elle denendi, geçti.
- Elle oynanış, savaş dengesi, gerçek özel ses/video dosyasıyla deneme ve gamepad ile yönetici **denenmedi**.

## 14. Bilinen sorunlar
- Yeni oyunlarda menü videosu, müzik ve yükleme ekranı atanmadıkça yoktur; arayüz çerçeveleri, özel dosyayla değiştirilmedikçe ortaktır.
- F2 müzik ve yükleme panelleri ortak (Melmont) ayar dosyalarını yazar; diğer oyunların ataması `game.json` / yöneticidedir.
- Yeni oyunda ortak kapıların koşulu yoktur; kapatmak için `@kapi`. Ortak haritalardaki düşmanlar durur; `@harita-bos` kaldırır.
- Hikâye boss savaşı sürerken arena kapısı kapalıdır (eskiden çıkınca savaş baştan başlıyordu).
- Katalogda "geçici" görünen boss ve NPC'ler kutu görseli ve temel davranışla oynar.
- TXT'ye aktarmada yorumlar ve biçim korunmaz.
- TXT oyunlarında yalnız erişilebilen görseller ve oyunun özel dosyaları yüklenir.
- Büyük özel dosyalar tarayıcı deposunu ve paket boyutunu büyütür (dosya 25 MB, toplam 80 MB).

## 15. Senin yapman gerekenler
PR'ı inceleyip CI sonucuna bakmak, korumalı dev sürümünde oynayarak denemek, onaylarsan birleştirmek.

## 16. Talimat dışı eklemeler
Kayıtlı sahne değişince sorma, okunamayan kaydı kenara alma, `tests/manager_browser.py` ve CI adımı. İkinci turda: `@npc-diyalog`, `@kapi`, `@harita-bos` (nötrlenen içeriği hikâyeden ayarlamak için); hikâye boss savaşında arena kapısının kapanması; özel dosyalarda tür/boyut/ad denetimi.

## 17. Sonraki iyileştirmeler
Yöneticide yükleme süresi ayarı, F2 panellerinin seçili oyuna yazması, ortak bossların gerçek görselleri.

## Değişen ana dosyalar
`engine/{game,features,store,catalog}.js`, `engine/dsl/`, `engine/{script,condition,story,save,combat,rpg,validate,world}.js`, `game/{games,menus,hud,dialogue,growth,overlay,draw,soundtrack,loading,lacrimosa-combat}.js`, `game/{project,library}.json`, `game/games/`, `editor/{manager,story,driver}.js`, `main.js`, `style.css`, `tools/`, `tests/`. İkinci tur: `engine/{encounters,assets,url}.js`, `game/{bosses/index,look,package,menuvideo}.js`, `tools/add-game.js`.
