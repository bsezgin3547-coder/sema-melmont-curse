# Üç Cadı — görsel ve savaş entegrasyonu

Görev: `gorevler/three-witches-combat.md` · Tarih: 2026-12-26 · Branch: `claude/three-witches-combat`

## Değişen dosyalar
- Yeni: `game/three-witches-combat.js`, `game/packs/three-witches-arena.json`, `editor/three-witches-combat.js`, `tests/three-witches.test.js`, `assets/enemies/witch_*.webp` (7 atlas).
- Ortak (küçük ek): `game/bosses/index.js` (kayıt), `editor/panel.js` (F2 düğmesi), `game/packs/story.ch02.json` (`s02.temple`), `tests/story_flow.test.js` (`s02.temple` artık `waitKill` değil).
- `engine/` değişmedi.

## Savaş
- Faz I: üç araba, sürekli akan yol, oyuncuyu sola çeken kayma, ön sınır kör cadının arabası. Kardeşler sola kukla atar, kukla inince yakın dövüşçü olur. Kör cadı bar doldurur, 3 iğne vurur (dash ile kaçılabilir). Kardeşler ölmeden hasar almaz. Diriltme yok.
- Faz II: 2,5 sn ritüel, duman, kopya. Kopya Sema'nın görselini, saldırı klibinin vuruş kutusunu/zamanlamasını ve rüzgâr mermisini kullanır; oyuncu girişini okumaz. Daelish'e dokunulmadı.
- F2 → "Üç Cadı savaş testi": faz seçimi/reset, AI, hitbox, saldırı tetikleme, kardeş öldürme.

## Kararlar (hepsi arena paketinden ayarlanabilir)
- Kardeş canı `types` (140), kopya 260; en fazla 4 kukla (40 can, 8 hasar); fırlatma aralığı 4 sn; iğne 9 hasar, dikiş 9 sn; kopya kılıç 14, rüzgâr 12.
- Faz II'de yol durur, arabalar arasından kör cadınınki kalkar, enkazlar kalır. Kopyanın başında mor işaret var.
- Enkaz biraz geriye kayıp durur.
- Kayıt: savaş ortasında yükleme savaşı baştan başlatır. `s02.temple` adım sayısı, eski kayıtlarda adım kaymasın diye 3 yinelenen `music` adımıyla korundu. Sahne parmak izi değiştiği için eski kayıtta "Hikâye güncellendi" sorusu çıkabilir. Bu eski kayıt yolu elle denenmedi.

## Görseller
- Zemin `rembg` (isnet) ile ayrıldı. Kaynaklar lekeli gri olduğundan kenarlar yakından denetlenmeli.
- Koşu sheet'inde genç cadı 1-4, orta cadı 5-6. kareleri kullanır (göz bağı farkı). 7-8. kareler tam göz bağlı olduğu için kullanılmadı.
- Fırlatma ve ölüm klipleri iki kardeşte ortak. Ölüm sheet'indeki cadının iki gözü de bağlı; ayrı tek gözlü ölüm görseli yok.
- Fırlatma 4. karedeki uçan kukla kareden çıkarılıp motor mermisinin görseli yapıldı (çift görünmez).
- Sabit araba görseli yalnız referans olarak kullanıldı.
- Sema için saldırı görseli depoda yok; kopya da oyuncu gibi saldırırken koşu/duruş görselini gösterir, saldırı yerde renkli çizgiyle belli olur.

## Testler
- `node --test tests/three-witches.test.js`: 6/6 geçti.
- `npm test`: 122/122 geçti (çerçeveleme ve enkaz kayması ayarlarından önce; sonrasında yeniden çalıştırıldı).
- `npm run build`: başarılı.
- Chromium 1280×720: F2 ile faz I, kardeş ölümleri, ritüel ve kopya ekran görüntüsüyle bakıldı, sayfa hatası yok.
- Çalıştırılmadı: elle oynanış, gamepad, ses, dar/mobil ekran, tam hikâyenin tarayıcıda oynanması. Denge oynanarak ayarlanmalı.
