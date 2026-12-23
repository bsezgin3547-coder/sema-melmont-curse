# Görev — Ghoul ve iskelet düşmanlarının entegrasyonu

GitHub deposu: bsezgin3547-coder/sema-melmont-curse

Yüklediğim ZIP dosyaları önceki oyun projemden kalan, animasyonları ve rigleri hazırlanmış düşman paketleridir. Bunları mevcut Ghost Engine motorumuza entegre etmeni istiyorum.

## 1. Ön hazırlık

- GitHub main dalının güncel halini incele.
- AGENTS.md, RAPOR.md, docs/ORTAK_BAGLAM.md, docs/ENGINE_SPEC.md ve docs/ASSET_SPEC.md dosyalarını oku.
- Yüklediğim ZIP dosyalarının tamamını, içlerindeki entegrasyon belgelerini, rig verilerini, görselleri ve animasyonları incele.
- Eski rig formatıyla mevcut motorun animasyon sistemini karşılaştır.

## 2. Rig entegrasyonu

- Mevcut rigleri ve animasyonları koru. Yeniden görsel veya animasyon üretme.
- Pivotları, parça sıralamalarını, dönüşleri, ölçekleri, animasyon zamanlamalarını ve olaylarını koru.
- Gerekirse eski rig formatını mevcut motor formatına dönüştüren tekrar kullanılabilir bir dönüştürücü oluştur.
- Her düşman için ayrı animasyon motoru yazma.
- Büyük motor değişikliği gerekiyorsa uygulamadan önce bana bildir.
- Kullanılmayan veya eski oyuna bağımlı kodları doğrudan yeni motora taşıma.

## 3. Ghoul ailesi

Paket içerisindeki bütün ghoul türlerini entegre et:

- Standart ghoul
- Asit ghoul
- Kırmızı ghoul
- Mezar ghoul

Her türün mevcut animasyonlarını ve belgelenmiş özel yeteneklerini incele.

Yürüme, koşma, bekleme, saldırı, hasar alma, ölüm ve mevcut diğer animasyonları bağla.

Asit mermileri, sıçrama saldırıları, dikenler, uzuv kopması, gömülme ve diğer özel mekanikleri pakette gerçekten mevcut oldukları ölçüde koru.

Özel mekanikler mevcut motor tarafından desteklenmiyorsa bunları raporla. Eksik mekanikleri çalışıyormuş gibi gösterme.

## 4. İskelet ailesi

- Mevcut iskelet rigini ve animasyonlarını entegre et.
- Pakette bulunan bütün silah ve kalkan varyantlarını kullanılabilir hale getir.
- Aynı rig ve animasyonları paylaşan ekipman varyantları oluştur.
- Her ekipman kombinasyonu için gereksiz rig veya görsel kopyalama yapma.
- Silaha uygun saldırı animasyonlarını, menzili ve saldırı zamanlamasını bağla.
- Ekipman kombinasyonları veri üzerinden değiştirilebilir olsun.

## 5. Düşman davranışları

Mevcut AI ve savaş sistemlerini kullan:

- Devriye
- Oyuncuyu algılama
- Takip
- Saldırı
- Saldırı sonrası toparlanma
- Hasar alma
- Ölüm

Hasar, can, hız, algılama mesafesi, saldırı menzili, bekleme süresi ve ruh ödülü gibi değerler düzenlenebilir veri olarak tanımlansın.

Henüz nihai oyun dengesi belirlenmedi. Geçici test değerleri kullan ve bunları raporla.

## 6. F2 geliştirici paneli

Bütün entegre edilen düşmanlar mevcut geliştirici panelinden test edilebilsin.

- Düşman türü seçme ve spawn etme
- Animasyon seçme ve önizleme
- İskelet ekipman varyantlarını seçme
- Hitbox ve hurtbox görüntüleme
- Düşman davranışlarını test etme

Mevcut savaş test haritasını kullan. Nihai harita tasarımı yapma.

F2 paneliyle ilgili başka bir görev yürütülüyor olabilir. Bu nedenle panelin genel mimarisini değiştirme.

## 7. Kurallar

- Sema'nın sprite ve animasyon dosyalarını değiştirme.
- Hikâye ve diyalog dosyalarını değiştirme.
- Mevcut kamera, kontrol ve fizik sistemlerini bozma.
- Yeni boss veya hayalet asker oluşturma.
- Motor ve oyun içeriği ayrımını koru.
- Gereksiz bağımlılık ekleme.
- Eksik asset durumunda mevcut placeholder sistemini koru.
- Başka geliştiricilerin güncel değişikliklerini ezme.

## 8. Test ve teslim

- Her düşman türünün rig çizimini ve animasyonlarını kontrol et.
- Animasyon geçişlerini, saldırı zamanlamalarını ve ekipman varyantlarını test et.
- Birden fazla düşmanın aynı anda çalışmasını test et.
- Mevcut motor testlerini ve build işlemini çalıştır.
- Mümkünse tarayıcı üzerinden gerçek oynanış testi gerçekleştir.
- AGENTS.md kurallarına uygun ayrıntılı Türkçe rapor oluştur.
- Çalışan, eksik ve test edilemeyen özellikleri ayrı ayrı belirt.
- Entegre edilen düşmanların, animasyonların ve ekipman varyantlarının listesini rapora ekle.

Ayrı bir branch oluştur ve değişiklikleri Pull Request olarak teslim et. Main dalına doğrudan merge etme.

GitHub'a dosya yazma, binary asset yükleme, kod çalıştırma veya PR oluşturma yetkin yoksa bunu başlangıçta açıkça belirt.

Görevi yalnızca planlama aşamasında bırakma. Yetkilerin ve mevcut motorun izin verdiği ölçüde entegrasyonu gerçekleştir.