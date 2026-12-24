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

## Paralel çalışma ve merge
- Göreve güncel main üzerinden başla. Görev adı, branch ve değiştirilecek ortak dosyaları başlangıçta bildir.
- UI, düşman/animasyon, hikâye ve harita görevleri kendi modüllerinde kalır. Ortak motor, game/draw.js, game/main.js, game/project.json ve ortak teknik belgelerde zorunlu değişiklikleri önceden koordinasyona bildir.
- Aynı ortak dosyayı değiştiren görevleri mümkünse sırala. İlgisiz refactor yapma.
- Varsayılan olarak görev başına tek branch ve tek PR kullan. Bağımlı PR zinciri ancak yönetim onayıyla.
- Teslim öncesi güncel main ile eşitle; çakışmada iki çalışmanın işlevini koru. Belirsiz durumda yönetimden karar iste.
- Merge yönetimin sorumluluğudur. Geliştirme ajanları kendiliğinden merge yapmaz. Başarısız veya eksik CI ile merge yapılmaz.

## Test ve kota verimliliği
- Küçük asset/veri değişikliklerinde dosya, format ve ilgili doğrulama; küçük kod değişikliklerinde hedefli test yeterlidir.
- Yeni mekanik veya motor değişikliğinde ilgili regresyon testlerini ekle ve çalıştır.
- Görev tesliminde genel motor testi ve build bir kez çalıştır; aynı kod için başarılı testleri gereksiz tekrarlama. GitHub CI genel doğrulama kapısıdır.
- Chromium testini değişen kullanıcı akışına odakla. Her küçük değişiklikte tüm tarayıcı, çözünürlük ve ekran görüntüsü matrisini tekrarlama. Kritik kayıt, hikâye, savaş ve giriş değişikliklerinde gerekli regresyonları koru.
- Main eşitlemesinden sonra etkilenen testleri çalıştır ve CI sonucunu kontrol et. Yalnız dokümantasyon çakışması için kapsamlı tarayıcı testi gerekmez.
- Test çıktısını kısa tut; başarısızlıkta ilgili ayrıntıyı incele. Başarılı testleri tekrar tekrar bağımsız denetleme. Test edilmemiş işleri açıkça belirt.
- Canlı oynanış testi kullanıcıya aittir; otomatik test bunu ikame etmez.

## Raporlama
- Her görev için Türkçe, kısa ve yeterli bir rapor oluştur: raporlar/<benzersiz-gorev-adi>.md (ör. ui-hud.md, enemy-ghoul-scale.md). Aynı isim varsa benzersiz görev/branch eki kullan; mevcut raporu ezme.
- Eski numaralı raporları koru. Düzeltmeleri ilgili rapora atıfla yeni raporda belirt.
- Görev, tarih, değişen dosyalar, kararlar, eksikler, test komutları ve gerçek sonuçları yaz. Başarısız ve çalıştırılmamış testleri ayır.
- Kök RAPOR.md yalnız yönetim tarafından güncellenir. Geliştirme ajanları bu dosyayı değiştirmez.
- Teslimde PR açıklamasına görev raporunun yolunu ekle.
