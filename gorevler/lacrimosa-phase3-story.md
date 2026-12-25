# Lacrimosa — son faz ve hikâye entegrasyonu
Güncel main üzerinden başla. AGENTS.md, raporlar/lacrimosa-rig-integration.md, raporlar/lacrimosa-combat-phase12.md ve raporlar/modular-game-engine.md dosyalarını oku. Mevcut rig ve savaş denetleyicisini kullan; yeni motor yazma.
## Görev
- İlk iki fazı koru. Üçüncü faza geçiş eşiğini mevcut veriye uygun, ayarlanabilir geçici değer olarak belirle ve raporla. Geçiş yalnız bir kez gerçekleşsin.
- Hazır phase3_transition klibiyle Lacrimosa'nın üç ekstra kolu kopup düşsün; gövde ve halo kalsın. phase3_idle kullan. Önceki fazın saldırılarını durdur, aktif el/kalkan/yakalama zincirlerini güvenli temizle, oyuncuyu serbest bırak.
- Hazır lacrimosa.avatar rigini kullan. Yaklaşık 5 metre boy, boyutuna göre düşük can. Alt uzuvları el biçiminde. Saldırılar: alt el stomp, çift üst kol swipe, dört el üzerinde hızlı charge, body slam ve ardından savunmasız fallen_idle/get_up. Mevcut klip ve eventleri kullan; gerçek hareket ve hasar motor tarafından yönetilsin. Yeni yakalama saldırısı ekleme.
- Avatar sayısı, canı, hasarı, hızları ve son faz bitiş koşulu veri üzerinden ayarlanabilir olsun. Geçici varsayılan olarak tek Avatar ve Avatar yenilince karşılaşmanın tamamlanması; bunu raporla. Hikâye kaynaklarıyla çelişiyorsa mevcut kesinleşmiş hikâyeyi koru ve farkı belirt.
- F2 mevcut Lacrimosa savaş testine faz III, Avatar saldırılarını tetikleme ve reset desteği ekle. Mevcut ilk iki fazın testleri çalışsın.
- Melmont ana hikâyesindeki Lacrimosa karşılaşmasını gerçek denetleyiciye bağla; mevcut diyalog, görev, ödül ve sonraki sahne akışını koru. Yeni modüler motorun game/bosses/index.js kayıt sistemini ve encounter sözleşmesini kullan. main.js'e özel boss bağlantısı ekleme. Hikâye boss savaşı tamamlanmadan ilerlemesin, arena çıkışı ve kayıt/yükleme davranışı tutarlı olsun. Sandbox ve diğer oyunların bağımsızlığını koru.
- Yeni görsel üretme, Plague Doctor veya genel 3D desteğine dokunma.
## Teslim
Hedefli faz geçişi, Avatar saldırısı/ölümü, temizleme ve hikâye ilerleme testleri. Teslimde bir kez npm test ve build; CI başarılı olsun. Gereksiz kapsamlı test matrisi veya bağımsız denetim yapma. Elle oynanış yapılmadıysa belirt. raporlar/lacrimosa-phase3-story.md dosyasında kararları, geçici denge değerlerini, eksikleri ve F2 kullanımını yaz. Ayrı branch ve PR aç; merge etme.
