# Arayüz

## Assetler
Kaynak sayfalar `reference/ui/`, oyun çıktıları `assets/ui/ui-*.png`. `python3 tools/ui_assets.py` çıktıları yeniden üretir (Pillow, numpy, scipy). Görsel eksikse arayüz yer tutucu çizer.

## HUD
- `game/hud.js` portre, barlar, adrenalin, hızlı yuvalar ve para göstergelerini çizer; `game/bar.js` uzayabilen barı ve canlı dolumu sağlar.
- Oyuncu HUD parçaları `reference/ui/hud-player.png`, boss barı `reference/ui/boss-bar.png` kaynağından kesilir. Süslü kırmızı bar yalnız boss içindir.
- Barların uçları sabittir, orta bölüm azami değerle uzar.
- Yeşil bar mevcut manayı gösterir (ayrı bir stamina mekaniği yoktur).
- Adrenalin mekaniği yoktur; `p.adrenaline` tanımlanana kadar dört gösterge boş kalır.
- Yağ eşyası yoktur; yuva 0 gösterir. Yuvalar yalnızca stok gösterir, kullanım çantadandır.
- Altın hikâye modunda görünür; hikâye hedefi görevlerin altında yazılır.

## Menü, boss barı ve bildirimler
- Oyun ekranları `ui-menu` sınıfını alır; F2 geliştirici pencereleri sade kalır.
- `game/overlay.js`: ekranın en üstünde sabit boss barı, ad barın içinde (boss türü oyuncuyu fark mesafesine girince, boss yaşadıkça; boss üzerinde dünya içi ad ve küçük can çubuğu çizilmez), görev bildirimleri, etkileşim tuşu çerçevesi, çark etkileri.
- Boss sayılan düşman: türü `boss` veya `boss.` ile başlayan ya da `phases` taşıyan.

## Diyalog
- `game/dialogue.js` mevcut hikâye düğümünü çizer: altta panel ve isim plakası, üstünde cevaplar, arkasında portreler. Tek seçenek varsa devam işareti görünür.
- Konuşan kahramansa maske durumuna göre Sema portresi sağda aynalanmış gösterilir; diğerleri düğümün kendi görsellerini kullanır.

## Perk ağacı ve ruh çarkı
- `game/growth.js`: ağaç `perks` verisinden kurulur (`requires`); isteğe bağlı `desc` ve `icon` alanları kullanılır, yoksa açıklama istatistikten üretilir.
- Bağlantı, üst perk açıldıysa aktif görseli kullanır.
- Çark sol yarım dairedir: 5 pozitif, 2 negatif yuva. Negatifler kilitlenemez; arınmada soluk ve "pasif" görünür. Dönüş yalnızca görseldir, sonuç `engine/rpg.js` tarafından hemen belirlenir.
