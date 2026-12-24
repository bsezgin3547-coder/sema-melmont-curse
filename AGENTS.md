# Sema Melmont Curse geliştirme kuralları

Her göreve başlamadan önce AGENTS.md, RAPOR.md, README.md ve ilgili teknik belgeleri oku. Aşağıdaki kurallar tüm depo için geçerlidir.

Görev bir dosyayla verildiğinde başlamadan önce ilgili `gorevler/gorev_NNN.md` dosyasını oku ve kabul ölçütlerini uygula. Arşivlenmiş görev metinlerini koru. Önceki görev dosyalarını silme, değiştirme veya üzerlerine yazma.

## Mimari ve veri
- Motor ile oyuna özel içerik kesinlikle ayrı olmalı.
- Bir mekanik tek bir sistem tarafından yönetilmeli.
- Ana HTML dosyası yalnızca başlangıç ve uygulama kabuğu olmalı.
- Monolitik, binlerce satırlık merkezi oyun dosyaları oluşturma.
- Kod tekrarından, gereksiz soyutlamadan ve aşırı mühendislikten kaçın.
- Oyun içerikleri mümkün olduğunca JSON ve doğrulanabilir veri formatları üzerinden tanımlanmalı.
- Yeni düşman, NPC, harita, diyalog, görev ve animasyon eklemek motor kodunu değiştirmeyi gerektirmemeli.
- Asset eksikse motor placeholder box ile çalışmaya devam etmeli.
- Sprite, rig ve fizik birbirinden bağımsız olmalı.
- Eski sistemlerin yerine yeni sistem yazıldığında kullanılmayan kodları kontrollü şekilde kaldır.
- İlgisiz dosyaları yeniden yazma.
- API anahtarlarını hiçbir zaman Git'e, client bundle'a veya oyun kayıtlarına koyma.
- Her görevde ilgili testleri çalıştır.
- Test edilmemiş özelliği çalışıyor olarak raporlama.
- Kullanıcı kararlarını izinsiz değiştirme. Belirsiz sayısal değerleri ayarlanabilir varsayılan olarak tanımla ve raporla.
- Oyunun özel yapılma amacı hakkında kod veya dokümantasyona yorum ekleme.

## Uygulama ve teslim

- JavaScript ES Modules ve Canvas 2D ile başla. Gamepad için tarayıcının Gamepad API’sini kullan. Yeni bağımlılık için somut ihtiyacı ve adaptör sınırını docs/DECISIONS.md içinde açıkla.
- engine/ içinden game/ veya editor/ içe aktarma. İçerik kimliklerini motor içinde sabitleme.
- Veri sözleşmesi değişince docs/ASSET_SPEC.md ile ilgili kabul senaryolarını birlikte güncelle. Kayıt sürümü değişirse eski verinin nasıl korunacağını belirt.
- Commit öncesi farkı kapsam ve gizli bilgi açısından incele.

## Raporlama

- Her geliştirme görevinin sonunda Türkçe bir ayrıntılı rapor oluştur. Depo kökündeki `raporlar/` klasörünü kontrol et ve sıradaki boş numarayı en az üç basamakla yaz. Örneğin 001 ve 002 mevcutsa `raporlar/rapor_003.md` oluştur.
- Önceki raporları silme, değiştirme veya üzerlerine yazma. Düzeltmeleri yeni raporda ilgili rapor numarasına atıfla belirt.
- Ayrıntılı rapora görev adını ve tarihini, yapılan işleri, değiştirilen dosyaları, alınan kararları ve gerekçelerini yaz. Kısmen tamamlanan işleri, eksikleri, hataları ve sınırlamaları ayrı belirt.
- Test komutlarını ve gerçek sonuçlarını kaydet. Başarısız testlerle çalıştırılmayan testleri ayır ve nedenlerini açıkla.
- Kök `RAPOR.md` dosyasını her görev sonunda Türkçe güncelle. Yalnızca kısa güncel durum, tamamlanan sistemler, açık sorunlar ve son ayrıntılı rapora göreli bağlantı içersin. Görev geçmişini ve ayrıntılı sonuçları arşivde tut.
- Teslimden önce son rapor bağlantısını doğrula ve önceki raporların değişmediğini kontrol et.
