# Oyun tasarımı

## Yolculuk

Köyde han, demirci, muhtar ve diğer NPC’ler etkileşim noktalarıdır. Bilgi topla, görev kabul et, dünya haritasında bölge keşfet ve at arabasıyla yolculuk et. Yolculukta farklı hızlarda kayan katmanlar derinlik verir. Kale ve savaş bölgeleri yan odalar ve boss odalarıyla bağlanabilir. Hedef koşulları sağlandığında görev aşaması ilerler ve ödül bir kez alınır.

Görsel yön Castlevania animesinin çizgi dilinden esinlenen özgün karanlık fantastik tasarımlar, elle boyanmış çevre, 2D sprite ve rig karışımıdır. Derinlik görseldir. Hareket ve çarpışma tek düzlemde çözülür.

## Karşılaşmalar

- Kılıç kombolarını ve hava saldırılarını zamanlama pencereleriyle bağla. Dash, çifte zıplama ve hava dash hareket seçenekleridir. Kırbaç uygun grapple noktalarıyla etkileşir.
- Maske, dualar, kırbaç ve rüzgâr kılıcı için hedef koşulları, kaynak tüketimi ve bekleme süresi veriden gelir. [Dua ve ekipman adları](LORE.md) için kesin etkiler henüz belirlenmedi.
- Görünürlük ve maddesellik ayrı koşullardır. Bir ruhu açığa çıkarmak onu kendiliğinden fiziksel hedef yapmaz. Bağlanma etkisini ve geçerli saldırıları düşman profili belirler. Her düşman için aynı sıra zorunlu tutulmaz.
- Ghoul’un ağız noktasından çıkan asit mermisi çarpınca efekt ve süreli tehlike alanı oluşturabilir. Mermiyle alanın hasar aralıkları ayrı tanımlanır.

## Gelişim

Can, yetenek kaynakları, ruh puanı, envanter, kılıç, kolye, küpe ve iksirler oyuncu durumuna dahildir. Kenshi, Hunter ve Spiritual perk dalları çifte zıplama, hava dash, rüzgâr kılıcı, kırbaç ve dua geliştirmelerini destekler. Dal dağılımı, ön koşullar ve maliyetler ayarlanacaktır.

## Ruh çarkı

1. Bir pozitif slotla başla. Çark deneyimiyle en fazla beş pozitif slot aç. Üçüncü pozitif açıldığında ikinci negatif slot da açılır.
2. Çevirmeden önce kilitleri ve toplam bedeli göster. Her pozitif kilit maliyeti %10 artırır. Önerilen ayarlanabilir hesap `taban × (1 + 0,10 × kilitSayısı)`. Örneğin taban 100 ve iki kilit için bedel 120. Yuvarlama kararı açık.
3. Bedel karşılanamazsa bakiye ve sonuçlar değişmez. Başarılı işlemde kilitli tür ve değer korunur. Diğer pozitiflerin hem türü hem değeri değişebilir. Her negatif slot yeniden çekilir. Aynı sonuç tesadüfen gelebilir.
4. Soul Water, negatif etkileri 5, 10 veya 20 dakika bastırır. Slotlar silinmez. Etki sırasında da negatifler yeniden çekilir. Süre bitince son sonuçlar uygulanır. Önerilen saat aktif oyun süresidir. Üst üste kullanım kuralı açık.

Deneyim eşikleri, bedeller, olasılıklar, stat aralıkları ve savaş dengesi içerik ayarlarıdır.
