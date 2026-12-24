# Kabul planı

## Görev 01 belge kontrolü

Git listesinden dokuz Markdown belgesini ve yedi dizin işaretçisini doğrula. Göreli bağlantıların hedeflerini aç. JSON örneğini ayrıştır. Teknik bölüm kodlarını aşağıdaki tabloyla bire bir karşılaştır. Kullanıcı kararlarını, özellikle çark sınırlarını, hikâye açıklamasını ve eksik medya davranışını belgeler arasında gözden geçir. Hazırlanan değişikliklerde `git diff --cached --check` çalıştır.

## Motor geliştirildiğinde uygulanacak senaryolar

Bu tablo planlanan kabul ölçütleridir. Test sonuçlarını görev için oluşturulan [ayrıntılı rapora](../raporlar/) yaz. [Güncel özet](../RAPOR.md) son rapora bağlantı verir. Aynı başlangıç verisi ve giriş kaydıyla tekrar et. Rastgele sonuçları testte kontrollü çekilişlerle besle.

| Kod | Senaryo | Beklenen sonuç |
| --- | --- | --- |
| C01 | Aynı adımları farklı çizim hızlarında yürüt, duraklat, geri dön ve bozuk sahne yükle | Aynı simülasyon durumu oluşur. Pause süresi eklenmez. Eski sahne çalışır ve abonelik çoğalmaz. |
| R01 | Zoom ve sarsıntı altında sınırda takip et, ekran noktasını dünyaya geri çevir, sprite’ı kaldır | Dönüşüm geri alınır. HUD sabittir. Katmanlar oranlı kayar. Kutuyla fizik aynı kalır. |
| P01 | Eğimden kenara yürü, platforma alttan zıpla, tavana ve ince duvara yüksek hızla çarp | Kenarda düşüş, platforma üstten iniş ve katı yüzeyde geçişsiz temas görülür. |
| I01 | Dört profilde saldırıyı yeniden ata, analog çubuğu deadzone içinde bırak, basılıyken gamepad’i çıkar ve tak | Tek basış tek eylemdir. Sürüklenme ve takılı giriş yoktur. Atama korunur. |
| A01 | Başında ve ortasında olay olan klibi sıfırdan iki tam tur ve çeyrek tur ilerlet, aynı pozu tekrar çiz | Başlangıç üç, orta olay iki kez gelir. Yeniden çizim olay eklemez. Döngüsel kemik ve tanınmayan rig reddedilir. |
| E01 | JSON ile yeni düşman ve NPC ekle, parça değiştir, bir örneği sil | Motor değişmeden yüklenir. Diğer örnek ve fizik korunur. Silinmiş hedef komut almaz. |
| B01 | Aynı vuruşu iki adım örtüştür, maddesiz ve bağlanmış profilleri karşılaştır, Ghoul asidini ince zemine at | Pencere başına tek isabet, profile uygun bağışıklık, ağızdan çıkış, tek çarpma ve süre sonunda alan temizliği görülür. Ölüm tek loot üretir. |
| D01 | Uçan, dört ayaklı ve menzilli profillerle hedefi yaklaştırıp uzaklaştır, boss eşiğini geç | Profilin hareketi ve recovery süresi korunur. Faz tek kez değişir. Ölümde saldırı kesilir. |
| W01 | Köyden geçerli ve bozuk kapıyı dene, grapple ve trigger sınırını geç, arabayla yolculuk et | Doğru spawn seçilir. Bozuk hedefte sahne korunur. Giriş tek kez çıkar ve parallax görünür. |
| T01 | Japonca sesi kaldır, üç tonu ayrı ayrı seçip ortak düğüme dön | Türkçe metin, ifade ve konuşmacı doğru kalır. Yalnız seçilen dalın sonuçları uygulanır. |
| K01 | Siyah fon, pan ve fade sırasında ayrı ayrı atla, normal bitişle karşılaştır | Kalıcı sonuçlar aynıdır. Geçici ses kapanır, kamera ve kontrol döner. |
| Q01 | NPC’den görev al, keşif hedefini tamamla, yükleyip bitiş olayını yinele | Aşama ve keşif korunur. Ödül ikinci kez verilmez. |
| G01 | 1, 3 ve 5 pozitif slotu dene, iki kilitle 100 taban bedeli çevir, üç Soul Water süresinde yeniden çek | Üçüncüde ikinci negatif açılır, altıncı pozitif açılmaz. Önerilen bedel 120 olur. Kilitler korunur. Negatifler çekilir ve 5/10/20 dakika sonunda son değerler etkinleşir. |
| S01 | Ekipman, perk, görev, çark ve ayarları kaydet ve yükle. Ardından kesik JSON ve ileri sürüm dene | Geçerli durum geri gelir. Hatalı aday canlı durumu ve sağlam kopyayı bozmaz. |
| U01 | Bir grubu sustur. Sahte backend ile aynı satırı iki kez üret, modeli değiştir ve yeniden üretimi zorla | Diğer gruplar duyulur. İlk tekrar önbellekten gelir. Model değişimi ve zorlanan işlem yeni istek üretir. Pakette anahtar ve servis çağrısı bulunmaz. |
| F01 | F2 ile hız ve god mode değiştir, yeniden başlat, izinli ayarı önizleyip aktar, panel kapalı build’i aç | Geçici değerler silinir. Sadece seçilen veri kalır. Dağıtımda panel açılmaz. |
| X01 | Harita, profil, klip, diyalog ve görev JSON’unu dışa ve içe aktar. Kopuk bağ ve yinelenen kimlik ekle | Geçerli veri anlamını korur. Hata alanı gösterilir ve sağlam proje değişmez. Aynı içerik aynı manifesti verir. |

Eski rig için kabul testi gerçek kaynak ve beklenen poz örnekleri geldikten sonra yazılacak.
## Görev 02 otomasyon haritası

| Test | Denetlediği alan |
| --- | --- |
| core.test.js | C01, R01, P01 ve I01 için adım, kamera, temas ve cihaz geçişi |
| animation.test.js | A01 için zaman aralığı, kemik dönüşümü ve yedek çizim |
| combat.test.js, gameplay.test.js | B01, D01, E01 için isabet, durum, AI, çoklu oda ve süreklilik |
| world.test.js | W01 için geçersiz hedef, kapılar, yolculuk ve eğimde iki yönlü hareket |
| story.test.js | T01, K01, Q01, U01 için dallanma, atlama, ödül ve eksik ses |
| rpg.test.js | G01 ve S01 için kilitler, bedel, iksir süreleri, yedek ve doğrulama |
| editor.test.js | X01 ve U01 için bağlantılar, içe aktarım, sahte ses sağlayıcısı ve önbellek |
| browser.py | F01 dahil tarayıcıda giriş, kayıt, diyalog, editör, geçersiz JSON ve üretim sürümü |

Bunlar yukarıdaki senaryoların alt kümeleridir. Özellikle gamepad donanımı, bütün görsel varyantlar, karışık ses çıkışı ve uzun süreli kare zamanı elle veya ek otomasyonla ölçülmelidir.
| enemies.test.js | A01, B01, D01, E01 için rig dönüşümü, anahtarlı poz, olay zamanı, ekipman, uzuv, bölünme ve gömülme |

## Hikâye kabul senaryoları (Görev 008)

| Test | Senaryo |
| --- | --- |
| story_flow.test.js | Üç tam yol, her beklemede kayıt/yükleme, tek seferlik sinematik, boss ölümü, oda ücreti, ad değişkeni, sürüm 1 kayıt, Arnin gizliliği |
| story_browser.py | Gerçek arayüzle iki isim ve iki son, kaydet ve devam et; savaş ve uzun yürüyüşler çoğunlukla F2 araçlarıyla geçilir |
| editor_browser.py | F2 hikâye editörünün sekmeleri, taslak doğrulama, JSON indirme/yükleme, geçici test araçları |
