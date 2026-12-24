# Görev 004 — Web geliştirme ortamı ve görev arşivi

22 Aralık 2026. Arşivdeki ilk boş rapor numarası 003’tür. [Görev metni](../gorevler/gorev_004.md)

## Yapılan işler ve kararlar

- Üretim ve geliştirme paketleri aynı doğrulanmış proje ve medya manifestini kullanıyor. Geliştirme paketi ayrıca F2 panelini, editörleri ve mock test tonunu içeriyor.
- Node sunucusu ses önizlemesini mevcut yerel servisten alıyor. Statik editör aynı tonun build sırasında oluşturulan WAV dosyasını kullanıyor. Satır bazında önbellek ve zorla yenileme sayfa oturumunda çalışıyor.
- Gamepad API çağrısı tarayıcı tarafından engellendiğinde oyun döngüsü klavye ve fare ile devam ediyor.
- Üretim Worker adı, asset dizini ve uyumluluk tarihi görevde verilen komutla eşleşiyor. Ayrı dev yapılandırmasında genel workers.dev ve sürüm önizleme adresleri kapalı. Access ile korunan hostname’in doğrulanması yetkili hesapta gerçekleştirilecek.
- GitHub Actions iş akışı PR ve main güncellemelerinde Node 24 testlerini, iki build’i ve Chromium kontrollerini çalıştıracak şekilde tanımlandı. Token yetkisi depo içeriğini okumakla sınırlı.
- Git geçmişindeki ilk üç görevin özetleri arşivlendi. Görev 004’ün metni ile önceki iki ayrıntılı rapor, ana daldaki sürümleriyle karşılaştırıldı.

## Değiştirilen dosyalar

| Alan | Dosyalar |
| --- | --- |
| Görev ve inceleme arşivi | gorevler/gorev_001.md, gorevler/gorev_002.md, gorevler/gorev_003.md, incelemeler/README.md |
| Kurallar ve kılavuz | AGENTS.md, README.md, RAPOR.md ve bu rapor |
| Paket ve web ortamı | package.json, .gitignore, tools/build.js, main.js |
| Ses önizlemesi | editor/panel.js, editor/voice.js, tools/static-voice.js |
| Cloudflare ve doğrulama | wrangler.jsonc, wrangler.dev.jsonc, .github/workflows/verify.yml, tests/browser.py |

## Test sonuçları

- `npm test` Node 24.22.3 üzerinde 24/24 geçti.
- `npm run build` ve `npm run build:dev` başarılı. Üretim paketinde 23, geliştirme paketinde 27 dosya var. Her ikisinde de üç manifest girdisi var. Dosya listesi ve hedefli kaynak taramasında backend kaynakları, bilinen hizmet anahtarı başlıkları veya proje belgeleri görülmedi.
- Yerel sunucu açıkken `python tests/browser.py` üç Chromium koşusunda geçti. Yerel geliştirme sunucusu ve statik geliştirme paketi için F2, eksik medya ile kutu gösterimi, JSON indirme ve yeniden yükleme, mock ses dosyasının medya olarak yüklenmesi ve önbellek kontrol edildi. Üretim paketinde F2 kapalı kaldı. Her üçünde manifest dosyaları, hareket, çanta, kayıt, yedek ve görev kabulü sınandı. Konsol veya sayfa hatası görülmedi.
- Statik paketlerde Gamepad API erişiminin reddi tarayıcı testinde canlandırıldı. Klavye ile oynanış devam etti.

## Eksikler, hatalar ve doğrulama sınırları

İlk paket taramasında geniş bir metin araması, bir nesnenin node alanını Node.js modül içe aktarımı olarak işaretledi. Arama içe aktarım dizgelerine daraltılınca kontrol geçti.

Canlı deploy, gerçek Cloudflare Access oturumları, ücretli servis ve fiziksel cihaz testleri yapılmadı. Access’in anonim, yetkisiz ve yetkili kullanıcılarla sınanması yayına hazırlık adımıdır. GitHub Actions’ın barındırılan çalıştırıcısındaki sonuç, PR’ın Checks bölümünden izlenebilir.
