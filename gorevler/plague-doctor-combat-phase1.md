# Plague Doctor — Aşama 2: Birinci faz
Güncel main, AGENTS.md, raporlar/threejs-rig3d.md ve mevcut boss registry/encounter sözleşmesini oku. Hazır rig3d.plague_doctor paketi ve 25 GLB klibini kullan. Yeni renderer veya rig yazma.
- Genel boss registry üzerinden bağımsız Plague Doctor denetleyicisi oluştur. F2 savaş test arenası ekle; AI aç/kapat, saldırı seçimi, reset, can ve enfeksiyon göstergesi. Mevcut 2D ve 3D önizlemeyi koru.
- Faz I: havada süzülen, kontrollü hareket eden doktor. idle/move/hurt ve staff_swipe/staff_slam yakın saldırıları. Animasyon marker ve anchor ile hasar/mermi zamanlaması; hareket motor fiziğinde.
- poison_projectile: staff_tip üzerinden zehirli mermi. poison_cloud: yeşil sis, doktor sis içinde görünmez olur, vanish/emerge ile güvenli yeniden konumlanır; görünmezlik süresi ve saldırı uyarıları okunabilir olsun.
- throw_vial: farklı kimyasal türleri aynı kliple fırlat. İki farklı kimyasalın yerdeki alanları temas edince uyarılı patlama oluşsun. Aynı tür temasında patlama olmasın.
- swarm_cast: right_hand üzerinden oyuncuyu takip eden sinek sürüsü, temasla enfeksiyon biriktirir.
- poison_absorb_start/loop/end: Sema'daki enfeksiyonu çekip kendi canını yeniler, oyuncu saldırıyla ritüeli kesebilir. Sıfır enfeksiyonda bedava iyileşme yok.
- Enfeksiyon 0–100, ayarlanabilir birikim/azalma, görünür gösterge. Geçici eşikler: 25 düşük zamanla hasar, 50 stamina yenilenmesi yavaşlar (mevcut motorun kaynak sistemini kontrol et), 100 daha yüksek zamanla hasar. Halüsinasyon, karakter kopyası veya enfekte ghoul yok. Eşikler ve bütün hasar/süre/hız/can değerleri veri üzerinden ayarlanabilir olsun.
- Eventleri bir kez tüket, anchor yüklenmeden saldırı başlatma, faz/ölüm/reset/sahne çıkışında mermi, sis, alan, sürü ve debuff temizliği yap. staff_butt slam anchor'ını kullan. Oyuncunun kaçınabileceği uyarı ve toparlanma süreleri olsun.
- Faz II ve hikâye bağlantısı sonraki görev; şimdilik faz I test karşılaşması. Yeni asset üretme. Efektleri basit motor çizimleriyle oluştur. Ortak motor dosyalarını gereksiz değiştirme.
- Hedefli saldırı, enfeksiyon, iyileşme kesintisi, reset testleri; teslimde bir kez npm test/build, CI başarılı. Gereksiz test matrisi ve bağımsız denetim yok. raporlar/plague-doctor-combat-phase1.md içinde geçici denge değerleri, F2 kullanımı ve doğrulanmayan noktaları belirt. Ayrı PR aç, merge etme.
