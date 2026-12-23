# Ghost Engine teknik şartnamesi

Bu belge hedef davranışı tanımlar. Bölüm kodları [kabul senaryolarıyla](TEST_PLAN.md) eşleşir. [Veri sözleşmeleri](ASSET_SPEC.md) yükleme sınırında, [oyun kuralları](GAME_DESIGN.md) içerik tarafında uygulanır.

## C01 · Çekirdek

HTML yalnızca canvas, uygulama kabuğu ve ES modülü girişini sağlar. Oyun başlangıcı içerik kayıtlarını motora geçirir. Sahne hazırlanırken manifest, şema ve bağlantılar doğrulanır. Zorunlu veri hatasında eski sahne korunur. Eksik medya için yedek gösterim kullanılır. Sahne kapanırken abonelikler ve sahneye ait kaynaklar bırakılır.

Tarayıcı kareleri arasındaki delta saniye olarak birikir. Ayarlanabilir başlangıç adımı 1/60 saniyedir. Tam adımlar tüketilir, kalan oran yalnızca çizim interpolasyonuna gider. Uzun kesintilerde birikim yapılandırılabilir sınırla tutulur, atılan zaman tanı paneline yazılır. Pause ve sekmeden dönüşte zaman tabanı sıfırlanır. Duraklamada arayüz çalışır, simülasyon saatleri durur.

Her adımda giriş ve AI niyetleri → hareket ve animasyon komutları → fizik ve mermi taraması → isabet ve durum çözümü → görev ve dünya değişiklikleri → salt okunur çizim görüntüsü. Olay kuyruğu adım, kaynak kimliği ve sıra taşır. Tüketilmiş olay tekrar dağıtılmaz. Fazı geçmiş komut sonraki adıma kalır. Oluşturma ve silme güvenli faz sınırında yapılır.

## R01 · Çizim

Canvas 2D adaptörü dünya konumundan kamera sol üstünü çıkarır, zoom uygular ve görünüm ofsetini ekler. İşaretçi için ters dönüşüm kullanılır. Kamera hedefi izler, görünür alanı harita sınırlarına sıkıştırır ve küçük haritayı ortalar. Sarsıntı sadece çizim ofsetidir. Parallax katsayısı kamera hareketini katman başına ölçekler.

Görünürlük testi dönüştürülmüş görsel sınırları kullanır. Katman, z sırası ve kararlı kimlik sırasıyla arka plan, sprite veya rig, ön plan ve ekran arayüzü çizilir. Işık ve efekt geçişleri dünya çizimi sonuna eklenebilir. Ekran dışı çizimin elenmesi simülasyonu değiştirmez.

## P01 · Fizik

Hareket niyeti, dürtü, hız ve yerçekiminden adım yer değiştirmesi hesaplanır. Gövde yol boyunca taranır, ilk temasa ilerlenir, normale giren hız kaldırılır ve kalan hareket teğet boyunca çözülür. Düz zemin ve eğimde destek normali izlenir. Kenardan çıkınca düşüş başlar. Duvar yatay ilerlemeyi, tavan yukarı hareketi keser. Tek yönlü platform yalnızca önceki ayak konumu üstteyken aşağı geçişi durdurur.

Fizik gövdesi, saldırı hacmi (hitbox) ve hasar alma hacmi (hurtbox) ayrıdır. Son ikisi temas adaylarını savaşa iletir. Görsel ölçek, kare boyutu ve kamera gövdeyi değiştiremez.

## I01 · Giriş

Klavye ve fare, yalnız sol el klavye, Xbox ve PlayStation profilleri aynı eylemler için basıldı, tutuluyor, bırakıldı ve eksen değerleri üretir. Yeniden atamada çakışmayı göster ve tercihi ayarlara kaydet. Native Gamepad API her karede okunur. Ayarlanabilir deadzone sonrası eksen yeniden ölçeklenir. Son etkin cihaz simgeleri belirler. Kopuş ve odak kaybında tutulan girişleri bırak. Yeniden bağlanınca profili geri yükle. Tek basış ilk simülasyon adımında bir kez tüketilir.

## A01 · Animasyon ve içe aktarma

Sprite sheet, frame sequence, baked 2D rig, hiyerarşik bone rig ve procedural sağlayıcıları aynı oynat, ilerlet, poz örnekle ve anchor sorgula sözleşmesini sunar. Poz örnekleme yan etkisizdir. Önce ebeveyn dönüşümü, sonra yerel pivot ve parça dönüşümü, ardından slot varyantı, renk maskesi ve z-order uygulanır. Klip hızı ve loop veriden gelir. Geçişte görseller karışabilir, olay yetkisi yeni oynatıma geçer.

Oynatım başlangıcında sıfır anını bir kez işle. Sonra geçen (önceki, yeni] aralığındaki tüm olayları zaman ve veri sırasıyla tüket. Birden fazla döngü aşılırsa aralığı döngülere böl, her yeni başlangıcı dahil et. Anahtar oynatım kimliği, döngü ve olay kimliğidir. Aynı pozu tekrar çizmek olay üretmez.

hit ve invulnerability savaşa, projectile mermi sistemine, sound sese, effect ve cameraShake çizime, impulse fiziğe, hidePart ve showPart poza, spawn varlık yönetimine komut gönderir. Olaylar görsel yüklenmese de klip verisiyle ilerler.

Legacy importer geliştirme aracında biçimi tanır, ortak rig verisine dönüştürür ve alan bazlı tanı verir. Tanınmayan girdi reddedilir. Gerçek örnekler gelene kadar uyumluluk doğrulanamaz.

## E01 · Varlıklar

Oyuncu, düşman, NPC, eşya, mermi, kapı ve trigger kimlikle izlenir. Tür tanımı yalnız gereken konum, gövde, görünüm, davranış, savaş ve etkileşim bileşenlerini seçer. Düşman profili ve modüler parçalar ayrı referanslardır. Silinen kimliğe gelen komut yok sayılır. Harita örneği kimliği kalıcı ilerlemeyi türden ayırır.

## B01 · Hareket, savaş ve mermiler

Hareket sistemi dash ve çifte zıplama haklarını yönetir. Savaş sistemi kılıç, combo devam penceresi, hava saldırısı, kırbaç, dua, maske ve rüzgâr eylemlerinde kaynak, cooldown ve hedef koşullarını denetler. Kabul edilen saldırı klip ve saldırı kimliği üretir. Temasta ruh durumu, hedef filtresi, hasar bağışıklığı ve daha önce vurulan hedefler kontrol edilir. Çoklu vuruş için ayrı pencere gerekir. Hasar ve durum etkileri uygulanır, knockback fiziğe gider. Ölüm bir kez bildirilir, loot tek kez çıkar.

Mermi sistemi anchor dünya pozundan yön ve hızla başlar. Yerçekimi, ömür ve süpürülmüş temasla ilerler. İlk geçerli çarpmada savaş isteği, efekt ve isteğe bağlı süreli alan üretir. Alan kendi temas aralığını tutar. Ömrü dolan mermi kaldırılır. Görsel eksikse tanımdaki yerel çıkış noktası kullanılır.

## D01 · Davranış

Veri profili algı, menzil, süre ve can koşullarından öncelik sırasıyla idle, patrol, chase, attack, recovery veya retreat seçer. Ölüm tüm niyetleri keser. Uçan profil yükseklik, dört ayaklı profil zemin takibi, menzilli profil mesafe niyeti üretir. Boss faz değişimi eşik başına bir kez işlenir. AI doğrudan hasar yazmaz. NPC için idle ve yürüyüş yeterlidir.

## W01 · Dünya

Harita yükleyici büyük ana görseli, parallax katmanlarını ve bağımsız geometriyi aynı dünya başlangıcına yerleştirir. Eğim, platform, kapı, spawn, grapple ve trigger kayıtlarını indeksler. Kapı koşulu sağlanınca hedef harita ve spawn doğrulanır, ardından sahne değişir. Trigger giriş ve çıkışları görev sistemine iletilir. Köy, han, demirci, muhtar, kale, savaş bölgesi, yan oda ve boss odaları içerikle kurulur. At arabası sahnesi katman kaydırma kullanır.

## T01 · Diyalog

Alt panelde konuşmacı, Türkçe altyazı, sol ve sağ yarım vücut portreleri ve duygu varyantları gösterilir. Japonca ses isteğe bağlıdır. Normal, agresif/küfürlü ve alaycı seçeneklerin koşulları değerlendirilir. Seçim bir sonraki düğümü ve görev sistemine giden bayrak veya görev komutlarını belirler. Dallar ortak düğüme dönebilir. Eksik ses ilerlemeyi bekletmez.

## K01 · Sinematik

Zaman çizelgesi statik görsel, siyah zeminde karakter, zoom, pan, fade, altyazı, ses ve sahne geçişini sıralar. Atlamada geçici ses ve kamera temizlenir, kalıcı sonuçlar ortak bitiş noktasında bir kez uygulanır ve giriş geri verilir.

## Q01 · Görev

Görev sistemi hikâye bayraklarını, kabul koşullarını, aşamaları, hedef sayaçlarını ve ödül kaydını yönetir. NPC, keşif ve ölüm olaylarını etkin hedeflerle eşleştirir. Dünya haritasındaki keşif kimlikleri saklanır. Tamamlama ile ödül işareti birlikte kaydedilir. Tekrarlanan olay ödülü çoğaltamaz.

## G01 · RPG

RPG sistemi can, kaynaklar, ruh puanı, envanter, ekipman, iksir, perk ve çark durumunun sahibidir. Savaş hasar değişimini buraya uygulatır. Ekipman, perk ve etkin çark sonuçlarından türetilen değerler yeniden hesaplanır. [Çark işlemi](GAME_DESIGN.md) maliyet, kilit, çekiliş ve deneyim değişimini tek işlemde uygular. Bastırma süresi bitince negatifler yeniden hesaba katılır.

## S01 · Kayıt

Güvenli adım sınırında [sürümlü durum](ASSET_SPEC.md) alınır. Depolama adaptörü yeni kopyayı doğrulamadan son sağlam kaydı değiştirmez. Yükleme ayrı bir aday üzerinde sürüm, alan ve içerik bağlantılarını denetler. Bilinen sürüm dönüşümleri sırayla yapılır. Bozuk veya ileri sürümde orijinali koru, açıklama ve yedekten dönüş seçeneği sun. Başarısız yükleme canlı durumu değiştirmez.

## U01 · Ses

Ana ses altında müzik, SFX, ortam ve diyalog grupları bağımsız düzeylere sahiptir. Tarayıcı ses izni beklerken oyun ilerler. Sahne değişiminde ilgili kanallar kapanır. Oyun yalnız hazır dosya oynatır. [ElevenLabs üretim süreci](ASSET_SPEC.md) geliştirme backend’iyle sınırlıdır.

## F01 · Geliştirici modu

F2 paneli FPS, varlık sayısı, fizik, box/sprite ve hitbox/hurtbox görünümünü sunar. Hız, jump, gravity, dash, hasar, god mode, teleport ve spawn denemeleri geçici oturum katmanındadır. Animasyon seçimi ve zaman çizelgesi, projectile, görev, diyalog, envanter, stat çarkı, perkler ve ElevenLabs ayrı test alanlarıdır.

Kalıcı aktarım yalnız izinli veri alanlarından fark üretir. Şema denetimi, önizleme ve açık uygulama sonrası proje JSON’una aktarılır. Hile ve test durumu normal kayda yazılmaz. Dağıtım build’i paneli, kısayolu ve geliştirme servislerini dışarıda bırakabilir.

## X01 · Editörler

Harita editörü geometri, eğim, kapı, spawn, grapple ve trigger düzenler. Varlık editörü düşman ve NPC profillerini bağlar. Animasyon editörü olay ve hitbox pencerelerini aynı zaman ekseninde gösterir. Diyalog ve görev editörü düğüm ve koşul bağlantılarını denetler. JSON import önce geçici modelde doğrulanır. Export aynı şema ve manifest denetiminden geçer. Eski Python araçları sağlanınca yalnız referans olarak incelenecek.

### Sandbox ekran koordinatları

Mantıksal görünüm 540 birim yüksekliğindedir. Genişliği viewport oranından hesaplanır. Canvas piksel tamponu CSS boyutu ve cihaz piksel oranına göre yenilenir. Kamera ve HUD aynı eşit eksenli ekran ölçeğini paylaşır. Kamera dünya koordinatlarına uygulanır, HUD kamera dönüşümünden sonra ekran koordinatlarında çizilir. Sema için varsayılan yakınlık 2,1 ve görünür yükseklik oranı 60 × 2,1 / 540’tır.
