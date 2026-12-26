# Rapor — Cellat Snough 3D model ve animasyon entegrasyonu

Görev: `gorevler/snough-rig3d.md` · Tarih: 2026-12-26 · Branch: `claude/snough-rig3d`

Savaş, AI ve hikâye bağlantısı yapılmadı. Yeni renderer yok; Plague Doctor ile aynı `rig3d` sistemi kullanıldı.

## F2 kullanımı
1. `npm run dev` → `?sandbox` → **F2** → **3D modeller** → model listesinden **snough**.
2. Animasyon (23 klip), **Baştan oynat**, **Duraklat / sürdür**, **Yön değiştir**, **Hız** (0–4], **Anchor göster**.
3. **3D test sahnesine git**: ayrı "Cellat Snough test sahnesi"nde Sema ile yan yana. Sahnede **Seçili klibi sahnede oynat** ve **devriye aç / kapat**.

## Değişen dosyalar
- Yeni: `assets/models/snough.glb`, `game/packs/rig3d.snough.json`.
- `game/packs/rig3d-test.json`: `model.snough` türü ve `rig3d.snough` haritası.
- `tools/convert-rig3d.js`: tekrarlanan event adı numaralanır (`axe_stuck`: `tug`, `tug.2`).
- `editor/rig3d.js`: devriye hızı paketteki `patrolSpeed` değerinden gelir (Snough 22,3 px/s ≈ 0,60 m/s).
- `docs/ASSET_SPEC.md`, `tests/rig3d.test.js`. Motor (`engine/`) değişmedi.

## Boyut
- `snough.glb`: 21,85 MB (20,8 MiB), Cloudflare 25 MiB sınırının altında. 204 453 üçgen, 3 doku.
- `snough_lite.glb` (11,4 MB, 65 178 üçgen, aynı dokular) eklenmedi; kalite habersiz düşürülmesin diye tam model kullanıldı. Mobilde yavaşsa dosya değiştirmek yeterli (klip adları ve süreleri aynı).
- Model ilk çizildiğinde yüklenir. Üretim build'i tüm `assets/` klasörünü kopyaladığı için dosya yayına da girer.
- Ölçek 37 px/m (Plague Doctor ile aynı). Çizim alanı 8 × 5,6 m.

## Klipler
| Klip | Süre (s) | Döngü | Faz | Sonraki | Eventler (s) |
|---|---|---|---|---|---|
| `idle` | 3.2 | evet | 1 | — | — |
| `phase2_idle` | 1.2 | evet | 2 | — | — |
| `walk` | 1.6 | evet | 1 | — | — |
| `run` | 0.8 | evet | 1 | — | — |
| `phase2_move` | 0.8667 | evet | 2 | — | — |
| `hurt` | 0.6 | hayır | 1 | idle | — |
| `death` | 3.4 | hayır | 2 | — | weapon_drop 1.1, knee_impact 1.7333, body_impact 3.0667, death_complete 3.4 |
| `axe_swing` | 1.8 | hayır | 1 | idle | impact 0.9 |
| `axe_slam` | 2.1 | hayır | 1 | idle | impact 1.2667, ground_impact 1.2667, vulnerable_start 1.3, vulnerable_end 1.6 |
| `axe_drag_attack` | 2.8 | hayır | 1 | idle | drag_start 0.3, drag_end 1.7333, impact 1.9667 |
| `phase2_transition` | 3.8 | hayır | 2 | phase2_idle | impact 0.9333, ground_impact 0.9333, roar_start 1.7333, roar_end 2.5333, phase2_start 3 |
| `triple_combo` | 3.3 | hayır | 2 | phase2_idle | impact_1 0.5333, impact_2 1.0667, impact_3 2.1667, ground_impact 2.1667, vulnerable_start 2.2, vulnerable_end 2.6667 |
| `spin_attack` | 2.6 | hayır | 2 | phase2_idle | impact_1 0.7667, impact_2 1.1333, impact_3 1.5667, vulnerable_start 1.8, vulnerable_end 2.2 |
| `grab` | 1.4 | hayır | 2 | — | grab_contact 0.6 |
| `grab_throw` | 2.2 | hayır | 2 | phase2_idle | impact 1.3, throw_release 1.3333 |
| `axe_stuck` | 1.8 | evet | 2 | — | vulnerable_start 0, tug 0.4667, tug.2 1.3333 |
| `axe_recover` | 1.7 | hayır | 2 | phase2_idle | axe_pulled 0.8333, vulnerable_end 1.6 |
| `execution_jump` | 1 | hayır | 2 | execution_air | takeoff 0.6667 |
| `execution_air` | 1.2 | evet | 2 | — | — |
| `execution_dive` | 0.4 | evet | 2 | — | dive_start 0 |
| `execution_impact` | 0.8 | hayır | 2 | execution_recover | ground_impact 0.0667, impact 0.0667 |
| `execution_recover` | 0.7 | hayır | 2 | execution_jump | — |
| `execution_final_recover` | 4.2 | hayır | 2 | phase2_idle | vulnerable_start 0.4, tug 2.3, axe_pulled 3.3, vulnerable_end 3.3333 |

Anchorlar (13): `axe_head`, `axe_blade`, `axe_tip`, `axe_handle`, `right_hand`, `left_hand`, `grab_anchor`, `right_foot`, `left_foot`, `chest`, `head`, `ground`, `root`.

## Kaynak uyumsuzlukları
- Görev dosyası ZIP ve 24 klip bekliyor; ZIP yerine ayrı dosyalar yüklendi ve 23 klip var. Kaynak rapora göre `kick` istek üzerine kaldırılmış. Eksik klip uydurulmadı.
- Yüklenen `rig3d.snough.json`, `animation_events.json` dosyasından dönüştürücüyle aynı çıkıyor; yalnız boş `emissive` ve `patrolSpeed` eklendi.
- Kaynak modelde bacak yoktu; paketteki bacaklar (`Snough_Legs`) sonradan eklenmiş (kaynak rapor).
- Kaynak raporun diğer kusurları geçerli: toplu parmaklar, omuzda yakın plan boşluk/esneme, etek–bacak kesişmesi, `spin_attack` sırasında ayak sürünmesi.
- `.blend`, lite model ve kaynak script/önizleme dosyaları depoya alınmadı.

## Lisans
Yüklenen dosyalarda lisans, telif veya kaynak bilgisi yok (GLB `asset` alanında yalnız üretici: Blender glTF I/O). Depo herkese açık. Dağıtım izni bu dosyalardan doğrulanamadı; push öncesi kullanıcıya soruldu ve 2026-12-26'da "lisans sorunu yok" onayı verildi. Kaynak modelin adı/lisans metni kayıtlı değil.

## Kontroller (gerçek sonuçlar)
- `npm test`: 127 geçti, 0 kaldı (1'i yeni).
- `npm run build`, `npm run build:dev`: başarılı.
- `tests/*.py` tarayıcı testleri yerelde çalıştırılmadı; PR CI'ında çalışır.
- Başsız Chromium (yazılım WebGL), elle betik: anchor'lu 34 eventin 3D konumu kaynaktaki `local` değerleriyle en çok 1,5 mm farklı; her klibin 13 karesinde çizim alanı kenarına taşma yok; 23 klip F2'de seçildi; test sahnesi görüldü; ölümün son karesi (yerde, `death` sonda kalıyor) incelendi. Betik depoya eklenmedi.

## Doğrulanmayanlar
- Kliplerin hareket halinde akıcılığı ve ağırlık hissi; gerçek GPU, mobil, FPS; canlı Cloudflare yayını.
- Sola dönüş aynalamadır; balta görünürde diğer ele geçer.
- `idle` duruşunda balta ucu zemin çizgisinin biraz altında görünür: uç modelde 2 cm aşağıda, kalanı kamera açısının izdüşümü.
- Göksel İnfaz klipleri yerinde önizlenir; sıçrama/düşüş yolu, seri sırası ve `execution_jump` 0,4 s'den başlatma sonraki görevde.
