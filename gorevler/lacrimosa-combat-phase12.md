# GÖREV — LACRIMOSA BOSS MEKANİKLERİ: FAZ I VE II

GitHub: bsezgin3547-coder/sema-melmont-curse

Güncel main üzerinden yeni branch oluştur. AGENTS.md, docs/ORTAK_BAGLAM.md, docs/ASSET_SPEC.md ve raporlar/lacrimosa-rig-integration.md dosyalarını oku.

PR #17 ile Lacrimosa'nın beş rig grubu ve 59 animasyonu motora entegre edildi. Mevcut animasyonları, eventleri ve anchor noktalarını kullan. Rigleri yeniden üretme.

## 1. Ana boss davranışı

Lacrimosa büyük taş elinin üzerinde oturan, fiziksel olarak yer değiştirmeyen bir boss. Saldırılarını çağırdığı taş eller üzerinden gerçekleştirir. Ana gövde HP, cooldown, el sayıları, hasarlar ve faz eşikleri düzenlenebilir veri parametreleri olmalı.

## 2. Faz I — Normal saldırı eli

lacrimosa.attack_hand rigini kullan.
- Sema'nın bulunduğu konuma yakın bir noktadan taş el çıkar.
- El çıkmadan önce kısa görsel uyarı göster.
- Mevcut animasyonlarla yere vurma veya yatay saldırı gerçekleştir.
- Hasarı yalnızca gerçek saldırı anında uygula.
- Saldırı sonrası el zeminin altına çekilsin.
- Aynı saldırı sürekli tekrarlanmasın; oyuncuya yeterli kaçınma süresi ver.

## 3. Koruyucu eller

lacrimosa.shield_hand rigini kullan.
- Lacrimosa'nın iki yanında aynalanmış iki büyük el çıkar ve koruyucu kafes oluşturur.
- Kafes kapalıyken ana boss doğrudan hasar almaz.
- Eller bağımsız HP değerlerine sahip; oyuncu elleri kırarak savunmayı bozabilir.
- Savunma süresi sınırlı olmalı.
- emerge, close, protect_idle, open, break ve retract animasyonlarını kullan.

## 4. Uzun yakalama kolu

lacrimosa.grab_arm rigini kullan. Kol zeminden çıkar, alt bağlantısı zemine sabit kalır.
- Sema'ya uzanır; grab_contact eventinde gerçek yakalama kontrolü yap.
- Sema saldırı alanı dışındaysa grab_miss çalışır.
- Başarılı yakalamada Sema'yı hareketli grab_anchor noktasına bağla.
- Yakalanan Sema normal hareket ve saldırı yapamaz.
- Kol Sema'yı tutar ve sıkar; crush_impact eventinde yüksek hasar uygula.
- release_target eventinde Sema'yı güvenli ve geçerli fizik konumunda serbest bırak.
- Yakalama kolunun bağımsız HP değeri olmalı.
- Kol ölümü, faz değişimi, oyuncu ölümü ve sahne değişiminde yakalama durumunu güvenle temizle. Kalıcı oyuncu kilitlenmesi olmasın.

## 5. Faz II — Rage

Belirlenen HP eşiğinde ikinci faza geç. Faz I saldırıları korunur, tempo ve tehlike artar.
- Uzun yakalama kolunun avucundan ikinci taş kol çıkar.
- rage_spawn_anchor ve rage_spawn eventini kullan.
- İkinci kol ana kolun hareketli anchor noktasını takip eder.
- chain_grab, chain_crush, chain_swipe ve ilgili zincir animasyonlarını kullan.
- Ana ve ikinci kolun saldırı durumlarını doğru yönet.
- Ana kol yok edildiğinde bağlı ikinci kol güvenli şekilde temizlenir.
- İkinci kol gerçek saldırı ve hasar mekaniklerine sahip olmalı.

## 6. Boss AI ve savaş dengesi

Mevcut mimariyle uyumlu ayrı boss denetleyicisi oluştur. Saldırı seçimi oyuncu mesafesi, aktif el sayısı, faz ve cooldown değerlerine bağlı olsun. Kontrolsüz saldırı yığılmasını engelle. Oyuncuya boss'a yaklaşma ve hasar verme açıklıkları sağla. Savaş parametrelerini düzenlenebilir veride tut. HP, faz eşiği, hasar, el sayısı ve saldırı sıklığı geçici ve ayarlanabilir olsun; nihai denge canlı testte belirlenecek.

## 7. F2 test sistemi

Mevcut rig önizlemesini koru. Gerçek oyuncu kontrolleri, hasar ve çarpışma sistemiyle çalışan oynanabilir Lacrimosa savaş testi ekle:
- Karşılaşmayı başlatma, sıfırlama.
- Faz I/II geçişi ve boss HP değiştirme.
- Normal saldırı eli, koruyucu kafes, yakalama kolu çağırma.
- İkinci kol saldırısını tetikleme.
- Boss AI açma/kapatma.
- Hitbox ve anchor gösterimi.
- Cooldown ve hasar değerlerini test amaçlı düzenleme.

## 8. Kapsam dışı

Faz III, üç kolun kopması, Avatar AI ve savaş mekanikleri, nihai hikâye entegrasyonu, yeni görsel/animasyon üretimi ve diğer boss/düşman mekaniklerini değiştirme bu göreve dahil değil. Faz III için genişletilebilir geçiş noktası bırak, uygulama. Mevcut animasyonların canlı görsel kalitesi henüz kullanıcı tarafından doğrulanmadı; karşılaşılan sorunları raporla.

## 9. Test ve teslim

Yakalama, bırakma, hasar eventleri, bağımsız el HP, kafes, faz geçişi ve ikinci kol bağlantısını test et. Sema'nın yakalamadan kaçabilmesini, tek eventin mükerrer hasar vermemesini, güvenli bırakmayı, kapalı kafesin boss'u korumasını, ikinci kolun doğru anchor'dan çıkmasını, reset sonrası geçici ellerin temizlenmesini ve ghoul/iskelet regresyonu olmadığını doğrula.

Hedefli Chromium savaş testi, npm test ve build çalıştır. Gereksiz uzun test döngüleri veya bağımsız denetimler yapma.

raporlar/lacrimosa-combat-phase12.md dosyasına geçici denge değerlerini, testleri ve eksikleri yaz. Ayrı PR oluştur. GitHub CI başarılı olmalı. Kendin merge etme. RAPOR.md dosyasını değiştirme.
