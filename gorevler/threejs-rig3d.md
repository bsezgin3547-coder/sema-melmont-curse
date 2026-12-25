# Aşama 1 — Three.js ile 3D karakter desteği
Güncel main üzerinden başla. AGENTS.md, docs/ORTAK_BAGLAM.md, docs/ASSET_SPEC.md ve raporlar/modular-game-engine.md oku. Kullanıcının yüklediği plague_doctor_complete_pack.zip içindeki GLB, animasyon eventleri ve preview kodunu incele.
## Amaç
Mevcut Canvas2D oyun motoruna Three.js ile canlı GLB karakter görüntüleme desteği ekle. Fizik, kamera, AI, hitbox, savaş ve hikâye mevcut motorda kalacak. Sprite ve 2D rig desteği değişmeden çalışmalı. Three.js yalnız görüntüleme ve animasyon katmanı.
## Kapsam
- Three.js ve GLTFLoader, AnimationMixer kullan; sıfırdan 3D renderer veya animasyon sistemi yazma. Sürümü sabitle, mevcut build ve Cloudflare dağıtımıyla uyumlu yerel paketleme yap.
- Genel, veri güdümlü rig3d karakter formatı oluştur. Plague Doctor ilk örnek; ileride Sema ve başka GLB modeller aynı sistemle kullanılabilsin. Model, ölçek, yön, zemin pivotu, kamera/ışık ve animasyon eşlemesi ayarlanabilir olsun.
- Ortak transparan WebGL renderer kullan; ortografik kamera ve mevcut 2D dünya koordinatları, zoom, yön ve zemin hizasıyla uyumlu çiz. 2D ve 3D karakterler aynı sahnede görünmeli; çizim sırası ve ön plan örtüşmesini koru. Basit çözüm tercih et; sınırlama varsa raporla.
- GLB kliplerini isimle oynat, loop/one-shot, hız, yeniden başlatma ve kısa ayarlanabilir crossfade destekle. Simülasyon durduğunda animasyon da dursun. Root motion oyun fiziğini değiştirmesin.
- animation_events.json zaman/anchor bilgilerini mevcut animasyon olay sistemine mümkün olduğunca bağla. Eventler loop ve klip değişimlerinde yanlışlıkla çift tetiklenmesin. staff_tip, staff_butt, right_hand vb. anchorların dünya koordinatları erişilebilir olsun.
- F2 mevcut rig önizlemesine 3D model seçimi, 25 klip seçimi, baştan oynatma, hız ve anchor gösterimi ekle. Plague Doctor modelini test sahnesinde mevcut 2D karakterlerle birlikte göster. Kamera hareketi ve yön değiştirme çalışsın.
- GLB yükleme hatası mevcut oyunu çökertmesin. Kaynakları tekrar kullan; sahne değişiminde gereksiz renderer/model birikmesin. Cloudflare tek dosya 25 MiB sınırını kontrol et; aşarsa kullanıcıya bildir, kaliteyi habersiz düşürme. Kaynak ZIP/.blend dosyalarını repoya koyma. Public repo olduğundan gizli bilgi ekleme.
## Kapsam dışı
Boss AI, zehir, enfeksiyon, faz geçişleri, hikâye entegrasyonu, Sema 3D dönüşümü, genel motor refactor ve yeni editör yazımı yok.
## Teslim
Önce çalışan en küçük çözümü kur. Hedefli GLB yükleme, animasyon, event/anchor ve kamera testi; teslimde bir kez npm test ve build. CI başarılı olsun. Gereksiz test matrisi veya bağımsız denetim yapma. raporlar/threejs-rig3d.md dosyasına F2 kullanımını, teknik kararları, performans ve çizim sınırlamalarını, gerçek oynanışta doğrulanmayan noktaları yaz. Ayrı branch ve PR aç, merge etme. GitHub yazma erişimin yoksa bunu başta belirt; public okuma erişimi yazma yetkisi değildir.
