# Güncel durum

## Görev ve tarih

Görev 01 — Proje temeli · 22 Aralık 2026

## Tamamlanan işler

Geliştirme kuralları, sistem sınırları, veri sözleşmeleri, oyun tasarımı, hikâye, kararlar ve kabul planı hazırlandı. Motor geliştirmesi Görev 02’ye bırakıldı.

## Değiştirilen dosyalar

README.md güncellendi. AGENTS.md, RAPOR.md ve docs/ altında ENGINE_SPEC.md, GAME_DESIGN.md, ASSET_SPEC.md, LORE.md, TEST_PLAN.md, DECISIONS.md eklendi. engine/, game/, assets/, editor/, tools/, tests/ ve reference/ dizinleri boş .gitkeep dosyalarıyla izleniyor.

## Çalıştırılan testler ve gerçek sonuçları

Python ile 9 belge, 7 dizin işaretçisi ve 23 bağlantı doğrulandı. JSON örneği ayrıştırıldı, olay zamanı ve anchor kontrolü geçti. Şartnamedeki 17 kod kabul tablosuyla bire bir eşleşti. git diff --cached --check hata vermedi. Manuel incelemede çark kuralları, final bilgisi ve eksik medya davranışında çelişki bulunmadı.

## Kısmen tamamlanan işler

Eski rig aktarımı için yalnız giriş ve hata sözleşmesi tanımlandı. Şemalar belge düzeyinde. Uygulama ve uyumluluk testi yok.

## Henüz yapılmayan işler

Motor, oyun, editör, ses servisi, çalıştırılabilir testler ve build altyapısı bu görevde geliştirilmedi. Tarayıcı, performans, gerçek cihaz ve oyun testleri çalıştırılmadı.

## Bilinen hatalar ve sınırlamalar

Eski rig dosyaları, gerçek şema ve beklenen poz örnekleri ile eski Python araçları sağlanmadı. Legacy uyumluluğu bilinmiyor. Çalışan sürüm bulunmadığından çalışma zamanı hataları değerlendirilemez.

## Alınan mimari kararlar ve gerekçeleri

Yeniden kullanım için motor ve içerik ayrıldı. Kare hızından bağımsızlık için sabit adım, eksik görsellerle test için bağımsız fizik, tarayıcıda içerik keşfi için manifest seçildi. Ayrıntılar [karar kaydında](docs/DECISIONS.md).

## Kullanıcı kararı gerektiren konular

Ayarlanabilir ilk öneriler 1/60 saniyelik fizik adımı, kilit başına taban bedelin %10’unu ekleme ve Soul Water için aktif oyun saatidir. Yuvarlama, iksirlerin üst üste kullanımı, denge değerleri ve perk dağılımı açık. Arnin’in gerçek adı, son tasarımı ve ekipman adları kesinleşmedi. Bunlar teknik başlangıcı engellemiyor.

## Bir sonraki göreve hazırlık

Önce doğrulama ve sahne yüklemeyi, ardından sabit adım, giriş, kutuyla çizim ve fizik akışını birlikte doğrula. Diğer sistemleri [şartname](docs/ENGINE_SPEC.md) ve [kabul planı](docs/TEST_PLAN.md) kodlarıyla takip et. Gerçek komutları README’ye ekle.

## Nasıl çalıştırılır ve test edilir

Şimdilik [README](README.md) içindeki Git kontrolleri ve test planının belge bölümü uygulanabilir. Oyun çalıştırma komutu henüz yok.

## Kısa görev geçmişi

- 01 · Proje kuralları, teknik şartnameler ve klasör yapısı oluşturuldu.
