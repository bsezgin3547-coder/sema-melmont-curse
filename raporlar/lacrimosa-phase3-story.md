# Lacrimosa — Son Ağıt karşılaşması ve Avatar

Tarih: 25 Aralık 2026.
Güncel `main` tabanı: `5857dd7`. Dal: `feat/lacrimosa-phase3-story`.

## Oyuncu akışı

Ana ibadet salonundaki müzik, sinematik ve konuşma bittiğinde kayıtlı Lacrimosa denetleyicisi çalışır. İlk iki fazın ardından gövde canı %25’e indiğinde etkin saldırılar ve esir tutulan oyuncu bırakılır. Mevcut `phase3_transition` üç ek kolun kopuşunu oynatır. Gövde ve halo `phase3_idle` ile sahnede kalır. Büyük bir darbe faz geçişini atlatamaz.

Son Avatarın ölüm animasyonu bitince boss yenilmiş sayılır. Hikâye katedral çıkışını açar, gizli ruh bayrağını verir ve rahibe dönüşe geçer. Son Ağıt ödülü mevcut `s04.claim` adımındadır. Savaş sırasında kapılar kilitlidir. Ölüm veya savaş ortasında alınan kaydı yükleme, mevcut encounter sözleşmesi uyarınca katedral savaşını Faz I’den başlatır. Ön konuşmayı tekrar oynatmaz ve erken ödül vermez. Eski kayıttaki geçici Lacrimosa düşmanı aynı anda ikinci bir boss oluşturmaz.

## Geçici denge ve geliştirme paneli

Ayarlar `game/packs/lacrimosa-arena.json` içindedir. Katedral bunları arena kimliği üzerinden kullanır. Varsayılan bir Avatar, 95 HP, vuruş başına 18 hasar. Önceki rig ölçeğinde yaklaşık 5 metredir. Yürüyüş hızı 65, dört el koşusu 300 dünya birimi/sn, koşu süresi 1,05 sn, toparlanma aralığı 1,2 sn. Alt el darbesi ve çift üst kol savurması klip marker’larında hasar verir. Gövde saldırısının savunmasızlık marker’ından itibaren alınan hasar ×1,5 olur; yerde 2,4 sn bekledikten sonra ayağa kalkar.

`avatarCount` bütün Avatarlar yenilene kadar savaşı açık tutar. Varsayılan `finish: "avatars"` zaferi son ölüm klibine bağlar. `"boss"` seçilirse bu noktada gövdenin hasar kilidi açılır ve son vuruş gerekir. İncelenen hikâye verisinde başka bir Avatar sayısı veya bitiş şartı belirtilmemiştir.

F2 → **Lacrimosa savaş testi** → **Karşılaşmayı başlat**. Paneli yeniden açıp **Faz 3** seçin, geçişin oynaması için paneli kapatın. Avatar doğduktan sonra aynı panelden dört saldırıyı ayrı ayrı tetikleyebilirsiniz. Elle tetiklemek için başlangıç AI seçimini kapatın. **Karşılaşmayı sıfırla** geçici varlıkları temizleyip Faz I’e döner.

## Değişiklikler ve test

- `game/bosses/lacrimosa-avatar.js` Avatar hareketi, hasar pencereleri ve son fazı yönetir. `game/lacrimosa-combat.js` mevcut denetleyici ve rig çizimini kullanır. `engine/combat.js` isteğe bağlı minimum can ve hasar çarpanını uygular.
- `game/packs/story.ch04.json`, arena verisi, kütüphane açıklaması, iki F2 paneli ve `docs/ASSET_SPEC.md` güncellendi. Hikâye komutu ve F2 aynı boss kaydını kullanır.
- `node --test tests/lacrimosa-phase3.test.js` ile geçiş, yakalama temizliği, dört saldırı, savunmasızlık, çift Avatar, kapı kilidi, kayıt yükleme ve rahibe dönüş geçti. Genel `npm test` ve `npm run build` geçti; production manifestinde 372 girdi var.
- Mevcut Chromium savaş testine F2’den üçüncü faza geçiş ve gövde saldırısından yerde beklemeye geçiş kontrolü eklendi. Elle oynanış ve görsel denge değerlendirmesi yapılmadı.
