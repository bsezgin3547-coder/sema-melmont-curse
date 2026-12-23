# Sema Melmont Curse · Ghost Engine

Canvas 2D ve JavaScript ES Modules ile çalışan 2.5D aksiyon RPG deneme dünyası. Sema sabit duruş görseliyle başlar ve yatay harekette sekiz karelik koşu döngüsüne geçer. Altı sahne, örnek görev ve sentetik medya içerir. Bu sürümdeki kısa diyaloglar ve yer adları test verisidir.

## Çalıştırma

Node.js 22 veya üstü ve npm kullan. Node 24 ile test edildi. Oyun ve yerel sunucu için paket kurulumu gerekmez. Depo kökünde çalıştır.

```sh
npm run dev
```

[http://127.0.0.1:4173](http://127.0.0.1:4173) adresini aç. Durdurmak için Ctrl+C kullan. ES modülleri ve manifest HTTP üzerinden yüklenir.

## İlk tur

1. D ile muhtara yaklaş, E ile konuş. Üç cevaptan birini seç ve görevi kabul et. Sinematiği E ile atlayabilirsin.
2. Tab ile çantayı aç. Kenshi dalında çifte zıplamayı ve Hunter dalında hava dash yeteneğini al. Envanter düğmeleri ekipmanı takıp çıkarır veya iksiri tüketir. Çarkta pozitif statı tıklamak kilidi değiştirir.
3. Köyde sola gidersen hana ulaşırsın. Sağdaki eğimleri geç, doğudaki kapıda E ile arabaya bin. Sarı halka yakınında kırbaç kullanarak yukarı çekil.
4. Savaş alanında kurdu yen. Ghoul’un asidinden kaçın. R ile maskeyi aç, yakındaki ruhu Q ile bağla ve saldır. Ortadaki kapı yan odaya, sağ uçtaki kapı üç fazlı boss’a açılır.
5. M ile keşfedilen yerleri ve görevleri gör. Esc menüsünden kaydet veya yükle. Kayıt tarayıcının bu adrese ait yerel deposundadır. İkinci başarılı kayıt önceki sağlam kopyayı yedekler. Odalar yeniden yüklenirken düşmanlar tekrar doğar.

## Kontroller

| Eylem | Klavye ve fare | Sol el | Standart gamepad |
| --- | --- | --- | --- |
| Hareket | A / D | A / D | Sol analog veya yön tuşları |
| Zıpla / dash | Space / sol Shift | W / sol Shift | A / B veya × / ○ |
| Kılıç / kırbaç | Sol / sağ tık | F / G | X / Y veya □ / △ |
| Dua / maske | Q / R | Q / R | LB / RB veya L1 / R1 |
| Rüzgâr / etkileşim | F / E | C / E | RT / yukarı |
| Çanta / harita | Tab / M | Tab / Z | B8 / aşağı |
| Duraklat | Esc | Esc | B9 |

Ayarlar menüsünde profili seç, eksen ölü bölgesini veya tuş kodlarını değiştir. Çakışan atamalar yer değiştirir. Gamepad menülerinde yön tuşlarıyla düğmeler arasında gez, alt yüz tuşuyla seç. Sayısal alanlar ve editör için klavye ve fare kullan. Ayarları korumak için kaydet.

## Editör ve F2

- F2 ile duraklat ve paneli aç. Varsayılan auto görünümünde Sema için koşu hızı 16 FPS’tir. F2’de Koşu FPS alanından 12–24 seçebilir, ayrıca box, sprite ve rig görünümlerini deneyebilirsin. FPS, fizik durumu, hitbox, hurtbox, god mode, kamera yakınlığı, konum ve denge ayarlarını buradan dene.
- Sahne seçip **Git**, düşman seçip **Spawn**, mermi seçip **Mermi** düğmesine bas. Diyalog, görev ve sinematik kayıtları da aynı şekilde başlatılır. Kaydırıcı, seçilen klibin başlangıç yüzdesini belirler.
- **İçerik editörü** içinde önce bölüm, ardından kayıt seç. maps görünümünde noktaları sürükle. clips görünümünde imleci taşı ve olay düğmesine bas. types, nodes ve quests alanlarını formdan düzenle. Yeni nesneler, bağlantılar ve diğer alanlar için alttaki JSON’u kullan.
- **Taslağı doğrula** geçerli bölümü bellekte tutar. Bölüm değiştirmeden önce bu düğmeye bas. **Oturum ayarlarını taslağa al** geçici denge değerlerini settings bölümüne aktarır. **JSON indir** tüm projeyi dışa aktarır.
- Dosya seçiciden tam bir project.json aç. **Uygula ve baştan başlat** doğrulanmış taslak ile yeni test oturumu açar. Kalıcı proje için indirdiğin dosyayı inceleyip `game/project.json` olarak kaydet ve sayfayı yenile. Kaynak dosyalar tarayıcıdan otomatik olarak değişmez.
- F2 ile konum, denge, god mode, sahne veya test verisi değişince normal kayda yazma kapanır. Sayfayı yenileyip kayıt yükleyerek normal oturuma dön.
- **ElevenLabs · Mock** seçili Japonca satırların yerel test tonunu üretir. Kimlik, model, metin veya ayar değişince önbellek anahtarı değişir. Canlı servis bağlantısı yoktur. Anahtar girme.

## Test ve build

```sh
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Son komut Python 3 ile statik paketi [yerel olarak](http://127.0.0.1:8080) sunar. Build, üretilmiş dist dizinini yeniden oluşturur. Özel dosyaları burada saklama. Dağıtımda dist içeriğini HTTP kökünden sun. Geliştirici paneli ve yerel servis pakete girmez.

İsteğe bağlı tarayıcı testi için Python 3.10+ ve Playwright gerekir. Sistemde chromium yoksa Playwright tarayıcısını kur. Ayrı terminalde `npm run dev` çalışırken, güncel build ile aşağıdakileri çalıştır.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

## Teknik belgeler

[Depo kuralları](AGENTS.md) · [Durum raporu](RAPOR.md) · [Motor şartnamesi](docs/ENGINE_SPEC.md) · [Veri biçimleri](docs/ASSET_SPEC.md) · [Mekanikler](docs/GAME_DESIGN.md) · [Hikâye](docs/LORE.md) · [Test kapsamı](docs/TEST_PLAN.md) · [Kararlar](docs/DECISIONS.md)

engine/ ortak sistemleri, game/ içerik ve oyun ekranlarını, assets/ medyayı, editor/ geliştirme arayüzünü, tools/ yerel sunucu ve build araçlarını, tests/ testleri içerir. reference/ eski örnekler için ayrılmıştır.

## Ekran ve kamera

Oyun tarayıcı penceresini doldurur. F4 veya Ayarlar içindeki Tam ekran düğmesi tarayıcının tam ekran modunu açıp kapatır. Ayarlar → Yardım etkin profilin tuşlarını gösterir. Kamera varsayılan 2,1× yakınlıkta Sema’nın ayakta görünür boyunu ekran yüksekliğinin yaklaşık %23’ünde tutar. Geliştirme sürümünde F2 → Zoom canlı önizleme sağlar. Yerel sunucu açıkken `python tests/viewport.py` ile ekran ve giriş kontrollerini çalıştır.
