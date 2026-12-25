# Lacrimosa savaş testi — Faz I ve II

25 Aralık 2026 · Başlangıç sürümü `bb67b59` · `feat/lacrimosa-combat-phase12`

## Oynanış ve test paneli

Sandbox'ta F2 → **Lacrimosa savaş testi** → **Karşılaşmayı başlat**. Lacrimosa düz zeminli test avlusunda sabit durur. Oyuncu mevcut kılıç, kırbaç, mermi, hareket ve kaçınma kontrollerini kullanır. F2’den karşılaşma sıfırlanabilir, faz ve can değiştirilebilir, çağrılar tetiklenebilir, AI ve hitbox/anchor çizimi açılabilir. Elle çağrıda da faz ve aktif el sınırı geçerlidir. Kontrollü deneme için AI başlatmadan önce de kapatılabilir. İlk CI koşularında otomatik saldırı ile elle çağrı çakışınca panel açık kalmıştı. Geçiş ekranı ilk simülasyon adımından önce açılıp bekleyen girdileri temizler. Chromium senaryosu artık karşılaşmaya AI kapalı girer, yeni haritanın simülasyonunun ilerlediğini bekler ve çağrının kabul edilip panelin kapandığını doğrular.

Ana gövdenin çağrı animasyonundaki command marker'ı elleri çıkarır. Normal el uyarının ardından sırayla vurur veya savurur. Darbe yalnız impact anında değerlendirilir. Kafesin iki tarafının ayrı canı vardır. İkisi de kapandığında gövde korunur. Bir taraf kırılırsa koruma aynı anda kalkar. Kapalı kalma süresi dolunca kafes açılır ve çekilir.

Yakalama grab_contact anında Sema'nın hurtbox'ı ile sınanır. Tutulan Sema grab_anchor'ı izler; crush_impact hasarı ve release_target bırakmayı tetikler. Bırakma test avlusunun yürünebilir düz zemininde ve yatay sınırları içinde yapılır. Faz II çağrısında ikinci kol rage_spawn marker'ında ana avuçtan çıkar. Çıkış noktası her adımda ana kolu izler. İkinci kol hedef yönünü saldırıya başlamadan seçer; zincir yakalama/sıkma ile savurma dönüşümlüdür. Ana kol yok edilirse çocuk ve tutuş temizlenir.

## Geçici denge

`game/packs/lacrimosa-arena.json` içindeki test haritasının encounter alanı varsayılanları tutar.

| Parametre | Değer |
| --- | ---: |
| Gövde / normal el / her koruyucu el / her yakalama kolu HP | 420 / 48 / 60 / 85 |
| Faz II geçişi | %55 HP |
| El sınırı / yakınlık mesafesi | 2 / 155 dünya birimi |
| Çağrılar arası açıklık | 2,4 sn; Faz II’de ×0,65 |
| Ön uyarı / kapalı kafes / sıkma öncesi tutma | 0,7 / 3 / 0,65 sn |
| Darbe / sıkma hasarı | 14 / 32 |
| Temas kontrolünün yarı genişliği ve yüksekliği | 36 dünya birimi |

## Dosyalar ve doğrulama

- `game/lacrimosa-combat.js` fazları, bağımsız elleri, rig yerleşimini ve marker temelli durum geçişlerini yönetir. `game/draw.js` savaş aktörlerini mevcut çizim döngüsüne alır. `engine/pivot-rig.js` kafesin iki parçasını kendi durum ve canlarıyla çizer.
- `engine/world.js` denetleyiciyi fizik adımına bağlar ve sahne çıkışında temizler. `engine/combat.js` hedefin koşullu hasar engelini kontrol eder. `editor/panel.js` ve `editor/lacrimosa-combat.js` F2 savaş araçlarını sağlar.
- `tests/lacrimosa-combat.test.js` kafesin süresini, bağımsız HP’yi, faz eşiğini, kapasiteyi ve çıkışı sınar. `npm test` genel motor ve ghoul/iskelet regresyonlarını kapsar.
- `tests/lacrimosa_combat_browser.py` gerçek F2, klavye ve Chromium Canvas yolunu kullanır. Kaçırma, tek darbe, sıkma, güvenli bırakma, faz ve ölüm temizliği, zincirin iki saldırısı, reset ve harita çıkışı kontrolleri geçti. İlk denemede ikinci kolun kavrayışı yerdeki hedefe erişmedi; saldırı başlangıcında hareketli avuçtan oyuncuya yönlendirme eklendi ve kontrol geçti.
- `npm run build:dev` ile statik test paketi oluşturuldu. Hedefli Chromium testi ayrıca `.github/workflows/verify.yml` içinde mevcut tarayıcı kontrollerinden sonra çalışır.

Genel sonuç: `npm test` 85/85 geçti; `npm run build` 369 manifest girdisiyle tamamlandı.

## Sınırlar

Faz III, Avatar ve hikâye karşılaşması bu teslimin kapsamı dışında. Faz geçişinin tek giriş noktası denetleyicinin phase metodudur. Denge ve animasyonların canlı görsel değerlendirmesi kullanıcı oynanış testini bekliyor.
