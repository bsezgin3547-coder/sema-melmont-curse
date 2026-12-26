# Plague Doctor — ikinci faz ve hikâye bağlantısı

Tarih: 2026-12-26 · Dal: `claude/plague-doctor-phase2`

## Yapılanlar

- Can %50'ye inince bir kez `phase2_transition` oynar. Tek büyük vuruş canı eşiğin altına indiremez. Faz I saldırıları ve tehlikeleri temizlenir, oyuncunun enfeksiyonu korunur. Geçiş sırasında doktor hasar almaz. `phase2_start` markerında faz II başlar.
- Faz II: `phase2_idle/move/hurt`, atılma (hız ile, kenar sınırına uyar), çift savurma (iki ayrı hasar), zehir patlaması (yakın alan hasar, enfeksiyon, kısa süreli sis). Asa saldırıları ve asa anchorları kullanılmaz.
- Serum yan etkisi: saniyede 2 can kaybı. Belirli aralıklarla öksürük nöbeti; `vulnerable_start` ile `vulnerable_end` arasında 1.5 kat hasar alır ve ekranda uyarı görünür.
- Ölüm: tehlikeler ve enfeksiyon temizlenir. Zafer, ölüm klibi bitince sayılır.
- Hikâye: `s01.clinic` sahnesindeki yer tutucu `spawn` + `waitKill`, gerçek `encounter` komutuyla değiştirildi. Diyalog, sinematik, müzik, bayraklar, görev altını ve sonraki sahne aynı. Savaşta kapılar kilitli. Ölüm ve kayıttan yükleme savaşı baştan başlatır. 100 ruh ödülü ölüm klibi bitince bir kez verilir. Eski kayıttaki yer tutucu düşman satırı silinir (ikinci boss oluşmaz). Adım sayısı değişmesin diye `spawn` yerine aynı müzik komutu tekrarlandı.

## F2 kullanımı

F2 → "Veba Doktoru savaş testi" → karşılaşmayı başlat → F2 ile aynı paneli tekrar aç.

- "Faz 1" / "Faz 2": o faza doğrudan geçer.
- "Faz II geçişini oynat": serum ve asa animasyonunu gösterir.
- Faz II'de: Atılma, Çift savurma, Zehir patlaması, Öksürük nöbeti düğmeleri.

## Geçici kararlar (`game/packs/plague-doctor-arena.json` → `phase2`)

| Ayar | Değer |
| --- | --- |
| Faz eşiği `at` | 0.5 (600 canın yarısı) |
| Geçişte dokunulmazlık `transitionSafe` | 1 (açık) |
| Hız / saldırı bekleme | 125 / 0.6 sn |
| Atılma hasarı / enfeksiyon | 20 / 10 |
| Çift savurma (vuruş başına) | 13 / 7 |
| Zehir patlaması | 18 / 24, yarıçap 105 |
| Serum can kaybı `self` | 2/sn, `canKill: false` (1 canda durur, son vuruş oyuncunun) |
| Öksürük `cough` | 11 sn arayla, döngü 2.8 sn, hasar 1.5 kat |

- Hikâye savaşı arena değerlerini `preset` ile paylaşır; yalnız başlangıç konumu (`bossX` 370) farklıdır.
- Hikâyedeki boss canı artık 600'dür (yer tutucu 340 idi).

## Değişen dosyalar

`game/plague-doctor-combat.js`, `game/packs/plague-doctor-arena.json`, `game/packs/story.ch01.json`, `game/library.json`, `editor/plague-doctor-combat.js`, `tests/plague-doctor.test.js`.

Ortak motor dosyalarında küçük eklemeler:
- `engine/rig3d.js`: aktör isteğe bağlı `states3d` ile duruş kliplerini değiştirebilir.
- `engine/script.js`: denetleyici `defeated === false` derse `encounter` adımı bekler. Bunu tanımlamayan boss'lar eskisi gibi davranır.

Üç Cadı dosyalarına ve normal düşman AI'ına dokunulmadı.

## Testler

- `npm test`: 126/126 geçti (faz geçişi, faz II saldırıları, serum ve öksürük, hikâye zaferi/kayıt/çift boss için yeni testler).
- `npm run build`, `npm run build:dev`: başarılı.
- Chromium (yazılım WebGL): F2'den geçiş ve dört faz II hareketi, ayrıca `s01.clinic` hikâye savaşının açılışı ekran görüntüsüyle kontrol edildi; sayfa hatası yok.

## Sınırlamalar ve doğrulanmayanlar

- Bırakılan asa yalnız geçiş klibi boyunca görünür, klip bitince kaybolur. Uygun bir asa asset'i yok; yeni model üretilmedi.
- Denge elle oynanarak denenmedi.
- Hikâye savaşı baştan sona tarayıcıda oynanmadı; ilerleme otomatik testle doğrulandı.
- Klinikteki yükseltilmiş platformlara çıkan oyuncuya karşı yalnız zehir patlaması tercih edilir; yeterince yüksekteki oyuncuya ulaşmayabilir.
- `docs/ICERIK_KATALOGU.txt` yeniden üretilmedi.
