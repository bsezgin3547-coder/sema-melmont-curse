# Mimari kararlar

| Karar | Gerekçe ve sonuç |
| --- | --- |
| JavaScript ES Modules, Canvas 2D ve native Gamepad API ile başla | Tarayıcı yeterliyken bağımlılık yükünü düşük tutar. TypeScript, React, Unity ve büyük framework zorunluluğu yok. Vite isteğe bağlı. WebGL, Phaser veya başka bir kütüphane somut ihtiyaç ve izole adaptör gerektirir. |
| Motor içerik kimliklerini dışarıdan alır | Aynı sistemler farklı oyunlara taşınabilir. Yeni içerik mevcut davranışlar içinde veriyle eklenir. |
| Mekanik başına tek durum sahibi | AI, animasyon ve giriş komut üretir. Kaynak ve hasar değişimleri aynı adımda iki kez uygulanmaz. |
| Sabit adım ve bağımsız poz örnekleme | Kare hızı olay sayısını belirlemez. İlk deneme için 1/60 saniye ayarlanabilir. Hızlı gövdeler yine taranır. |
| Görsel, gövde ve savaş hacimleri ayrı | Rig veya sprite değişimi oynanış geometrisini bozmaz. Eksik medya ile test yapılabilir. |
| Sürümlü veri ve üretilen manifest | Tarayıcı dizin listelemesine ihtiyaç kalmaz. Editör ve yükleyici aynı doğrulama kurallarını paylaşır. |
| Geliştirme araçları ve ses üretimi ayrı | Dağıtım çevrimdışı hazır ses oynatabilir. Anahtar sunucuda kalır. Denemeler proje verisini kendiliğinden değiştirmez. |
| Eski biçimler için dönüştürme sınırı | Gerçek örnekler olmadan alan eşlemeleri varsayılmaz. Çalışma zamanı eski araçlara bağlanmaz. |

Çark maliyeti ve süre varsayımları [oyun tasarımında](GAME_DESIGN.md) tutulur. Bunlar yapılandırılabilir. Karar değiştiğinde gerekçeyi ve etkilenen kabul senaryosunu birlikte güncelle.
