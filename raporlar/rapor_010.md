# Görev 010 — Rigli düşmanlar ve düşman test haritası

24 Aralık 2026. PR #7 sonrası `main` üzerinden.

## Yapılanlar

- Savaş alanındaki eski `ghoul` kutusu `ghoul.standard` ile değiştirildi (`game/project.json`). Eski `ghoul` tipi duruyor; bir savaş testi kullanıyor.
- "Düşman test alanı" (`arena`) eklendi. Köyde x=450'deki kapıdan giriliyor. 600 birim arayla: dört ghoul, yedi iskelet silahı ve arbaletli iskelet.
- Yedi silah çeşidi `game/packs/enemy-test.json` içinde sabit ekipmanla tanımlandı (dört kalkan türü ve kalkansız). Değerler `skeleton` tipinin kopyası; ana tipte yapılan denge değişikliği bunlara kendiliğinden geçmez.
- Motor, hikâye, F2, build ve Sema dosyaları değişmedi.
- Testler oyunun yüklediği birleşik veriyi kullanıyor (`tests/data.js`). `browser.py`'daki "dosyasız açılış" adımı artık paketleri koruyup yalnız medyayı çıkarıyor.

## Testler

- `npm test`: 46/46 geçti (yeni yedi iskelet tipi dahil).
- `npm run build`: başarılı.
- `tests/browser.py`, `tests/viewport.py`: Chromium'da geçti.
- `tests/enemy_browser.py`: geçti. On iki istasyonun hepsinde hareket, saldırı, Sema'ya hasar, ölüm ve rig parçası çizimi görüldü; hiçbiri kutu olarak çizilmedi. Mezar ghoul bölünüyor, iki yarısı ölüyor. Savaş alanında ghoul rig olarak çizildi.
- Oyun döngüsü, yapay zekâ, çizim ve kılıç girişi gerçek. Test Sema'yı istasyonlara ışınlıyor ve canını yüksek tutuyor.
- Kırmızı ghoul'un ısırma saldırısı tarayıcı koşusunda görülmedi; motor simülasyonunda tetiklendi.
- Ekran görüntüleri seçili anlardır; her animasyonun her karesi gözle incelenmedi. İnsan eliyle oynanış yapılmadı.

## Güncel `main` ile birleştirme

PR #4 birleştirildikten sonra `main` bu dala alındı. Çakışma yalnız `RAPOR.md` ve `rapor_009.md` dosyalarındaydı. PR #4'ün raporu 009 olarak korundu, bu rapor 010 oldu. F2, build ve test değişiklikleri `main`'deki haliyle alındı.

Birleşik kodda yeniden çalıştırıldı: `npm test` (46/46), `npm run build`, `build:dev`, `build:cloudflare`, `tests/browser.py` (geliştirme sunucusu, `dist`, `dist-dev`), `tests/viewport.py`, `tests/enemy_browser.py`. Hepsi geçti. Cloudflare canlı yayını doğrulanmadı.

## Açık konular

- `wolf`, `boss`, NPC'ler ve hayalet hâlâ eski görselleriyle (istek dışı).
- `project.json` artık içerik paketleri olmadan açılmıyor.
- PR #8 ile `RAPOR.md`, `project.json` ve `tests/browser.py` üzerinde küçük çakışma çıkabilir. PR #8 birleşirse test haritasına `?sandbox` adresinden girilir.
