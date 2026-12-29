# Ölü General: üç fazlı savaş ve hikâye entegrasyonu

- Görev: `gorevler/dead-general-combat-story.md`
- Tarih: 29 Aralık 2026
- Branch: `claude/dead-general-combat`

## Ne yapıldı
- **Faz I (1500–750 HP):** çift balta saldırıları, kombolar, atılma, platforma da ulaşan sıçramalı slam, parry/karşılık. Karşılık yalnız önden gelen saldırı gerçekten değdiğinde tetiklenir.
- **Faz II (750–0 HP):** `release_left` / `release_right` marker'ında iki balta ayrı `rig3d` aktörü olur, eldeki mesh gizlenir. General yumruk, tekme, omuz hücumu ve sarılarak ezme kullanır. Baltalar yatay, dikey ve çapraz saldırır; çizgi uyarı anında kilitlenir ve iki uyarı aynı anda başlamaz. Baltalar yok edilemez.
- **Faz III (0 HP):** ölüm ve ödül yok. Dönüşümden sonra 15 saniyelik simülasyon sayacı başlar; boss ölümsüzdür ve sersemlemez. Süre bitince baltalar düşer, düşüş klipleri oynar, zafer bir kez verilir.
- **Hikâye:** `s03.arena` sahnesindeki yer tutucu `spawn` + `waitKill`, `music` + `encounter` oldu. Adım sayısı ve kayıt sürümü değişmedi. Eski kayıttaki yer tutucu silinir.
- **F2:** "Ölü General savaş testi" (faz seçimi, geçişler, tek tek saldırılar ve balta desenleri, sayaç, AI, hitbox/anchor, denge alanları). Deneme meydanı: `dead_general.test`.
- 70 klipten 69'u savaşta kullanılıyor; yalnız `idle` kullanılmıyor. Model, rig ve animasyon dosyaları değiştirilmedi.

## Değişen dosyalar
- Yeni: `game/dead-general-combat.js`, `game/dead-general-axes.js`, `game/packs/dead-general-arena.json`, `editor/dead-general-combat.js`, `tests/dead-general-combat.test.js`, bu rapor.
- Ortak (Sir Woof çalışmasıyla çakışabilir): `game/bosses/index.js` (+2 satır), `editor/panel.js` (+2), `game/library.json`, `game/overlay.js` (boş can çubuğu için `barStays`), `game/packs/story.ch03.json`, `docs/ASSET_SPEC.md`.
- `engine/` ve diğer boss modülleri değişmedi.

## Kararlar (ayarlanabilir, geçici)
- Can, hasar, bekleme ve hız değerleri arena paketindedir; canlı oynanışla dengelenmedi.
- Rage parıltısı modelin arkasına canvas ile çizilir; modelin malzemesine dokunulmadı.
- Deneme meydanı ve `s03.arena` platformları korunur; yalnız sıçrama ve yakalama saldırıları platforma çıkar.
- Yakalama gerçek temas ister; dash dokunulmazlığı ve God modu yakalanmayı önler.

## Kontroller
- `node --test tests/dead-general-combat.test.js`: 14/14 geçti (model yerine sahte anchor ile).
- `npm test`: 175 geçti, 0 kaldı. `npm run build`: başarılı (401 manifest girdisi).
- Chromium (dev sunucusu, gerçek üç model, F2): üç faz, balta ayrılması, yakalama/bırakma, sayaç, düşüş ve ölüm görüntülerle kontrol edildi; sayfa hatası yok. Balta uyarısı görüntüyle yalnız dikey desende doğrulandı.
- PR #33, CI `verify` (785c335): **başarılı**.
- Yerelde çalıştırılmadı: `tests/*.py` tarayıcı paketleri (CI kapısı).
- Test edilmedi: hikâye karşılaşmasının tarayıcıda oynanması (yalnız Node testinde), gamepad, ses, canlı oynanış hissi ve denge.

## Eksikler
- **CC BY 4.0 atfı oyunda görünmüyor.** Depoda künye ekranı gibi uygun bir altyapı bulunamadı. Atıf `assets/models/dead_general_LICENSE.txt` içinde; dosya `dist/` içine kopyalanmıyor. Yayından önce atıf oyunda veya sitede gösterilmeli.
- Savaşa özel yeni replik ve ses eklenmedi; savaş öncesi mevcut diyalog korunur.
- `docs/ICERIK_KATALOGU.txt` güncellenmedi: main'de zaten eskiydi ve yeniden üretmek diğer boss satırlarını da değiştiriyor.
