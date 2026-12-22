# Sema Melmont Curse geliştirme kuralları

Her görevden önce README.md, RAPOR.md ve ilgili şartnameleri oku. Aşağıdaki kurallar tüm depo için geçerlidir.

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
- Her görev sonunda RAPOR.md güncelle.
- Kullanıcı kararlarını izinsiz değiştirme. Belirsiz sayısal değerleri ayarlanabilir varsayılan olarak tanımla ve raporla.
- Oyunun özel yapılma amacı hakkında kod veya dokümantasyona yorum ekleme.

## Uygulama ve teslim

- JavaScript ES Modules ve Canvas 2D ile başla. Gamepad için tarayıcının Gamepad API’sini kullan. Yeni bağımlılık için somut ihtiyacı ve adaptör sınırını docs/DECISIONS.md içinde açıkla.
- engine/ içinden game/ veya editor/ içe aktarma. İçerik kimliklerini motor içinde sabitleme.
- Veri sözleşmesi değişince docs/ASSET_SPEC.md ile ilgili kabul senaryolarını birlikte güncelle. Kayıt sürümü değişirse eski verinin nasıl korunacağını belirt.
- RAPOR.md başındaki güncel durumu yenile, geçmişe kısa bir satır ekle. Çalışmayan ve çalıştırılmayan testleri ayır. Commit öncesi farkı kapsam ve gizli bilgi açısından incele.
