# Nalenia: iki fazlı boss entegrasyonu

Tarih: 27 Aralık 2026 (ortam tarihi). Taban: `main` eb285c8. Branch: `claude/nalenia-complete`.

## Önce okunacaklar
- **Model dosyaları depoda yok.** `nalenia_phase1.glb` ve `nalenia_phase2.glb`, yükleyenlerin verdiği CC-BY-4.0 lisansı taşıyor; bu lisans Malenia karakterinin (FromSoftware) haklarını kapsamıyor. Yeniden dağıtım izni doğrulanamadığı için `.gitignore` ile dışarıda tutuldu. Yönetim karar verirse `assets/models/` içine elle kopyalanır.
- Dosyalar yokken oyun motor kuralı gereği kutu gösterir ve savaş çalışmaya devam eder. Cloudflare canlı testinde gerçek model görmek için dosyaların dağıtıma eklenmesi gerekir.
- Kullanılırsa gösterilecek atıf: "Malenia (Elden Ring) T-Pose 3D Model", Rafael Nasser; "Malenia (Elden Ring) Furry T-Pose 3D Model", Kira Ortega; Sketchfab, CC-BY-4.0. Değişiklik: sadeleştirme, rig, animasyon, katana eklenmesi.

## Tamamlananlar
- İki rig (`rig3d.nalenia`), F2 3D model önizlemesi ve model sahnesi. Modeller dövüş başlamadan yüklenip bir kez çizilir; bu sırada girdi kilitli ve "Nalenia yükleniyor" ekranı açık.
- Faz I: üçlü kombo, dönen kesiş, atılma/saplama, tekme, yakalama ve kaldırma, geri sıçrayarak kesiş, Waterfowl Dance (üç seri, seri başında yeniden yönlenme, sonunda açık verme).
- Geçiş: ilk bar 1 canda kalır, saldırılar ve alanlar temizlenir, diz çökme ve maske, parlama altında model değişimi, dolu ikinci bar. Bir kez olur.
- Faz II: pençe kombosu, avcı sıçrayışı, çapraz pençe, arkaya geçiş, kuyruk, hayalet kediler, Wild Dance, çürüme patlaması ve geçici zemin.
- Can yenileme yalnız hasar veren vuruşta (`lifesteal.perHit`). Çürüme zemini can vermez.
- AI yalnız konumlara bakar; bekleme süresi, tekrar engeli, kombo bağlama, geri çekilme, arkaya tepki.
- Hikâye: `s08.nalenia` artık `s08.duel` arenasında gerçek karşılaşmayı oynatır; kapı kilitli, zafer ikinci ölüm animasyonu bitince. Adım sayısı korunduğu için eski kayıt dövüşe düşer. Diyaloglar değişmedi.

## F2 kullanımı
F2 → "Nalenia savaş testi": başlat/sıfırla, AI, hitbox/anchor/durum, Faz 1/2, gerçek faz geçişi, tek tek saldırılar, can ve denge alanları. Faz geçişi sürerken saldırı başlatılamaz. Uzun denemede F2 "God" açılmalı.

## Değişen dosyalar
`game/nalenia-combat.js`, `editor/nalenia-combat.js`, `game/packs/nalenia-arena.json` (bütün denge sayıları), `game/packs/rig3d.nalenia.json`, `tests/nalenia.test.js`, `game/packs/story.ch08.json`, `game/library.json`, `.gitignore`.
Ortak dosyalar: `game/bosses/index.js`, `editor/panel.js` (birer kayıt), `engine/rig3d.js` ve `engine/rig3d-view.js` (yalnız `preload3d`/`preload` eklendi).

## Testler
- `npm test`: 143/143 geçti. Model dosyaları olmadan (CI koşulu) 142 geçti, 1 atlandı (GLB testi). `npm run build` iki durumda da başarılı.
- CI iş akışının yerel tekrarı (Node 22; CI Node 24 kullanıyor): `npm run build:dev`, `tests/browser.py`, `tests/manager_browser.py`, `tests/lacrimosa_combat_browser.py` model dosyaları olmadan geçti.
- Chromium (yazılım render'ı, yerel GLB'lerle): yükleme, F2 başlatma, iki formun görünümü, Waterfowl, geçiş pozları, hayaletler, sıçrama, çürüme bölgesi.
- Basit bot ölçümü: yerinde durana göre kaçan oyuncu Waterfowl'da 98 → 20, Wild Dance'te 123 → 7 hasar aldı.

## Depoya aktarım (27 Aralık 2026)
- Bundle'daki branch depoya alındı; `main` hâlâ eb285c8 olduğu için merge/rebase gerekmedi, kod değişmedi.
- Yeniden çalıştırılan (Node 22, model dosyaları olmadan): `npm test` 142 geçti, 1 atlandı (GLB testi); `npm run build` başarılı.
- Yukarıdaki 143/143 ve tarayıcı sonuçları bundle'ı hazırlayan oturuma aittir; aktarımda yeniden çalıştırılmadı. CI sonucu PR üzerinden izlenir.

## Geçici denge kararları
Faz I 900 can, Faz II 1100; vuruş başına 14 can yenileme; hasarlar 7–38; `boss.nalenia` ödülü eskisi gibi 100 ruh.

## Doğrulanmayanlar
- Canlı oynanış hissi, gerçek GPU performansı, ses, parlamanın model değişimini tam örtüp örtmediği.
- Hitbox'lar ayar dosyasındaki dikdörtgenlerdir; anchorlar efekt ve yakalama noktasında kullanılır, kılıç/pençe geometrisiyle piksel piksel eşleşme aranmadı.
- Etek ve pelerinde model kaynaklı küçük boşluk ve kopuk parçalar görülebilir.
