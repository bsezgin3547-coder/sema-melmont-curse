# Rapor — Veba Doktoru idle kilitlenmesi

Görev: `gorevler/plague-doctor-idle-fix.md` · Tarih: 2026-12-26 · Branch: `claude/plague-doctor-idle-fix`

## Kök neden
`anim3d.next = false` ("son karede kal") sis atışında, faz geçişinde ve ölümde ayarlanıyor. `play3d` yeni klip başlatırken bu bayrağı silmediği için karakterde kalıcı oluyordu. Sonraki tek seferlik klipler `next` klibine hiç geçmiyordu:

- `hurt` / `phase2_hurt` son karede kalıyor (idle gibi görünür), `roam` bu klibi beklediği için bir daha saldırı seçmiyordu.
- `poison_absorb_start` ve `phase2_cough_start` döngü klibine geçemiyor, saldırı hiç bitmiyordu (düzeltmeden önceki koddan çıkarım; ayrıca yeniden üretilmedi).

Yeniden üretim (otomatik AI, God, 120 sn): faz I'de 3 saldırı (savurma, darbe, sis) sonrası `hurt`'ta; geçiş klibiyle girilen faz II'de 2 saldırı sonrası `phase2_hurt`'ta kilitlendi. F2'den faz seçmek bu bayrağı ayarlamadığı için faz II'yi gizliyordu.

## Düzeltme
`engine/rig3d.js` · `play3d` içinde `delete a.next`. Bayrağı kullanan yerler (boss, `editor/rig3d.js`) klibi başlattıktan sonra ayarladığı için davranışları aynı. Saldırılar ve denge değerleri değişmedi.

## Testler (gerçek sonuçlar)
- `npm test`: 128 geçti, 0 kaldı. `npm run build`: başarılı.
- Yeni test düzeltme olmadan başarısız, düzeltmeyle geçiyor.
- Patch güncel main (815ac94) üzerine `git am` ile uygulandıktan sonra `npm test` (128 geçti) ve `npm run build` yeniden çalıştırıldı, ikisi de başarılı. CI sonucu PR üzerindedir.
- Yeni regresyon (`tests/plague-doctor.test.js`): yakın/uzak konum ve düzenli hasarla iki fazda otomatik AI; faz II'ye gerçek geçiş klibiyle girer, tüm saldırı türlerinin seçildiğini ve döngünün sürdüğünü denetler.

## Doğrulanmayanlar
Tarayıcıda gerçek model ve anchor'larla oynanış denenmedi; testte anchor yerine sabit noktalar kullanıldı. Zehir çekme ve öksürük artık her zaman tamamlandığı için dövüş hissi oynanışta yeniden değerlendirilmeli.
