# Rapor — Veba Doktoru birinci faz

Görev: `gorevler/plague-doctor-combat-phase1.md` · Tarih: 2026-12-26 · Branch: `claude/plague-doctor-phase1`

## F2 kullanımı
Geliştirme sürümü → `?sandbox` → **F2** → **Veba Doktoru savaş testi** → **Karşılaşmayı başlat**.
- Başlangıçta AI aç/kapat, **Boss AI**, **sıfırla**.
- Tek tek saldırı: savurma, darbe, mermi, sis, şişe, sinek, zehir çekme (enfeksiyon > 0 ister).
- Boss HP ve enfeksiyon alanları, hitbox/anchor gösterimi, bekleme ve yakın saldırı hasarları.
- Ölümsüz denemek için F2 → God.

## Değişen dosyalar
- Yeni: `game/plague-doctor-combat.js`, `game/packs/plague-doctor-arena.json`, `editor/plague-doctor-combat.js`, `tests/plague-doctor.test.js`.
- Ortak (küçük): `engine/combat.js` (`p.regenFactor`), `game/draw.js` (isteğe bağlı `encounter.drawHud`), `game/bosses/index.js`, `game/library.json`, `editor/panel.js`, `editor/lacrimosa-combat.js` (yalnız kendi karşılaşmasını görür).

## Geçici denge değerleri
Tümü `game/packs/plague-doctor-arena.json` `encounter` içinde; kesin karar değildir.

| Konu | Değer |
| --- | --- |
| Doktor | 600 HP; hız 55 (ekran dışında ×2,5); bekleme 1,2 sn |
| Savurma / darbe | 16 / 22 hasar; 8 / 10 enfeksiyon |
| Zehir mermisi | 12 hasar, 14 enfeksiyon, hız 260 |
| Sis | 5 sn, saniyede 9 enfeksiyon; 1,8 sn gizli, son 0,9 sn zeminde işaret |
| Şişe alanı | 9 sn; saniyede 6 hasar, 7 enfeksiyon; kimyasallar: asit, safra, miyazma |
| Tepkime | 1,1 sn uyarı; 30 hasar, 18 enfeksiyon |
| Sinek | 6 sn, hız 95, temasta saniyede 8 enfeksiyon |
| Zehir çekme | en az 20 enfeksiyon; saniyede 12 çeker, çekilen başına 1,5 HP; 4 sn; her hasar keser; 10 sn bekleme |
| Enfeksiyon | 2,5 sn temassız kalınca saniyede 3 azalır; 25: 1 hasar/sn; 50: mana (stamina çubuğu) dolumu %45; 100: 6 hasar/sn |

## Kararlar
- Stamina motorda `mana` kaynağıdır; yavaşlayan onun dolumudur.
- Arena kamerayı 1,7 zoom'a alır, çıkışta geri verir; doktor uzaktayken saldırmadan yaklaşır.
- Faz II olmadığı için HP 0'da `death` klibi oynar ve son karede kalır (klip pakette faz II duruşuyla hazırlanmıştır).
- Saldırı anı klip marker'ından, konumu anchor'dan gelir. Model yüklenmeden saldırı başlamaz.

## Testler (gerçek sonuçlar)
- `npm test`: 116 geçti, 0 kaldı (8'i yeni).
- `npm run build`, `npm run build:dev`: başarılı.
- Yazılım WebGL'li Chromium'da geçici betik: saldırılar F2'den ve AI ile çalıştırıldı, ölüm görüldü, konsol hatası yok. Bu betik depoda ve CI'da değil. Sis döngüsü ve kamera dışında kalma hataları burada bulunup düzeltildi.

## Doğrulanmayanlar ve sınırlamalar
- İnsan eliyle oynanış, zorluk/denge, gamepad, gerçek GPU performansı ve canlı yayın.
- Hareketsiz duran oyuncuda enfeksiyon hızla 100'e çıkar; denge oynanışta ayarlanmalı.
- Efektler basit çizimdir; ses yok. Sinek sürüsü vurularak dağıtılamaz.
- Faz II, hikâye bağlantısı ve kayıt yok; savaş sırasında alınan kayıt karşılaşmayı geri getirmez.
