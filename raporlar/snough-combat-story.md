# Rapor — Cellat Snough savaşı ve hikâye bağlantısı

Görev: `gorevler/snough-combat-story.md` · Tarih: 2026-12-26 · Branch: `claude/snough-combat`

Mevcut 23 klip, eventler ve anchorlar kullanıldı. Yeni model, rig veya renderer yok. Diğer bosslar ve normal düşman AI değişmedi.

## F2 ile deneme
`?sandbox` → **F2** → **Cellat Snough savaş testi** → **Karşılaşmayı başlat**, sonra paneli yeniden aç.
Panelde: AI aç/kapat, hitbox/anchor, Faz 1 / Faz 2, faz geçişi, her saldırı, **Göksel İnfaz serisi**, iniş sayısı, boss HP, bekleme ve hasar alanları, sıfırlama. Ölümsüz denemek için F2 ana panelindeki **God**.

## Savaş
| | Faz I (ağır) | Faz II (%50 can altında) |
|---|---|---|
| Hareket | `walk` 36 px/s, uzaktaysa `run` 92 px/s | `phase2_move` 118 px/s |
| Saldırılar | savurma 24, darbe 32 (şok 18), sürükleme 30 | üçlü kombo 18+18+28, dönme 3×17, yakalama 34, Göksel İnfaz |
| Bekleme | 1,5 sn | 0,55 sn |

- Can 800. Tek vuruş faz eşiğini atlayamaz; geçiş bir kez oynar ve o sırada Snough hasar almaz.
- Kombonun son darbesi ıskalarsa balta saplanır (`axe_stuck` → `axe_recover`), Snough 1,5 kat hasar alır.
- Yakalama yalnız `grab_contact` anında el Sema'ya değerse olur; Sema `grab_anchor`'ı izler, `throw_release`'te zemine bırakılır.
- Faz I'de vurulunca `hurt` oynar (en sık 6 sn'de bir); Faz II sendelemez.

### Göksel İnfaz
Sıçrar ve kadrajın üstünden çıkar → zeminde yalnız bir gölge Sema'yı izler → hedef kilitlenir (kırmızı dar alan + turuncu şok alanı, 0,5 sn) → 0,16 sn'de iner. Kilit ile darbe arası yaklaşık 0,73 sn.
- Dar alan (baltanın altı, yarı genişlik 16 px + Sema'nın gövdesi): anında ölüm. Zıplamak kurtarmaz; yana kaçmak, dash dokunulmazlığı ve God kurtarır.
- Şok dalgası (110 px): 22 hasar; havadaki Sema'ya vurmaz.
- Seri sırayla 3, 4, 5 iniş; sonra `execution_final_recover` ile uzun savunmasızlık. İlk kullanım Faz II'den 6 sn sonra, tekrar 22 sn.
- Kamera Sema'da kalır.

Bütün süre, alan, hasar ve hız değerleri `game/packs/snough-arena.json` içinde; **geçicidir**, oynayarak ayarlanmalı.

## Hikâye
- `s06.snough` sahnesindeki yer tutucu `spawn` + `waitKill`, `encounter` adımına çevrildi. Adım sayısı aynı tutuldu (ilk adım müzik tekrarı), eski kayıtların adım numarası kaymaz; kayıttaki eski Snough düşmanı silinir.
- Zafer ölüm klibi bitince sayılır; ruh ödülü (100) bir kez verilir, `boss.snough.down` bayrağı mevcut sahneden gelir. Sema ölürse karşılaşma baştan başlar.
- **Harita değişikliği:** `s06.gate` içindeki iki tek yönlü platform kaldırıldı; Snough oraya ulaşamadığı için güvenli nokta oluyordu.

## Değişen dosyalar
Yeni: `game/snough-combat.js`, `editor/snough-combat.js`, `game/packs/snough-arena.json`, `tests/snough.test.js`.
Değişen: `game/bosses/index.js`, `editor/panel.js` (F2 düğmesi), `game/packs/story.ch06.json`, `game/library.json`. `engine/` değişmedi.

## Kontroller
- `npm test`: 135 geçti, 0 kaldı (7'si yeni `tests/snough.test.js`); güncel `main` ile birleştirildikten sonra.
- `npm run build`, `npm run build:dev`: başarılı.
- `tests/*.py` tarayıcı testleri yerelde çalıştırılmadı; PR CI'ında çalışır.
- Başsız Chromium (yazılım WebGL), F2'den: gölge takibi, kilit işareti, iniş, şok dalgası, savunmasızlık, yakalama ve saplanma ekran görüntüleriyle görüldü; konsol hatası yok.

## Doğrulanmayanlar
- Gerçek zamanlı oynanış: ağırlık/hız hissi, zorluk dengesi, saldırıların okunabilirliği.
- Gerçek GPU, mobil, dokunmatik kontrol, FPS (model 204 bin üçgen).
- Ses: Snough için yeni ses efekti eklenmedi.
- Sola dönüş aynalamadır; balta diğer ele geçmiş görünür.
