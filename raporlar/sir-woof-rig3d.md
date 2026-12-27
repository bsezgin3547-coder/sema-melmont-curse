# Rapor — Sir Woof 3D model, rig ve animasyon

Görev: sohbetten verildi (Sir Woof 3D model, rig ve animasyon üretimi) · Tarih: 2026-12-27 · Branch: `claude/sir-woof-rig3d`

Savaş AI, hasar, HP, faz mekanikleri ve hikâye bağlantısı yapılmadı. `engine/`, `editor/` ve diğer boss dosyaları değişmedi.

## F2 kullanımı
1. `npm run dev` → `?sandbox` → **F2** → **3D modeller** → **sir_woof**.
2. 40 klip tek tek seçilir; **Baştan oynat**, **Duraklat / sürdür**, **Yön değiştir**, **Hız**, **Anchor göster**.
3. **3D test sahnesine git**: "Sir Woof test sahnesi" (Sema ile boyut karşılaştırması). **Seçili klibi sahnede oynat**, **devriye aç / kapat**.

## Değişen dosyalar
- Yeni: `assets/models/sir_woof.glb` (5,5 MiB), `assets/models/sir_woof_LICENSE.txt`, `game/packs/rig3d.sir_woof.json` (rig, test türü ve haritası; paralel işlerle çakışmasın diye ayrı paket), `tools/sir-woof/` (GLB'yi kaynaklardan yeniden üreten scriptler).
- Değişen: `tests/rig3d.test.js` (1 test), `docs/ASSET_SPEC.md` (üretim komutu).

## Model
- Kurt yeniden modellenmedi (17 817 üçgen). Kaynakta gövde çapraz duruyordu; +Z'ye hizalandı ve 5,2 kat ölçeklendi. Omuz (cidago) yüksekliği yaklaşık 3 m, yele dahil 3,6 m, boy yaklaşık 5,6 m.
- Doku yeniden boyandı: lacivert üst kürk, kirli beyaz alt kürk; ağız, burun ve pençeler kaynaktan korundu.
- Eklenenler: parlayan sarı gözler, üç katlı metal omuz plakaları, küçük altın taç. Bunlar kemiğe sabit ayrı parçalardır.
- Kılıç: yaklaşık 5,4 m, kesiti 1,45 kat kalınlaştırıldı. Sap ağızdan yan geçer, namlu sağ taraftan geriye süpürülür. `head_bone` → `weapon` → `sword` kemiğine bağlı.

## Rig
`root`, `pelvis`, `spine_01`, `spine_02`, `chest_bone`, `neck`, `head_bone`, `jaw_bone`, iki kulak, dört kuyruk kemiği, dört bacakta `upper/lower/foot/toe`, `weapon`, `sword`. Bacak pozları IK ile hesaplanıp klibe 30 fps olarak yazıldı; çalışma anında IK yok.

Anchorlar (13): `root`, `ground`, `head`, `jaw`, `sword_handle`, `sword_blade`, `sword_tip`, `front_left_paw`, `front_right_paw`, `rear_left_paw`, `rear_right_paw`, `chest`, `tail_tip`.

## Klipler
| Klip | Süre (s) | Döngü | Faz | Sonraki | Eventler (s) |
|---|---|---|---|---|---|
| `idle` | 3.6 | evet | 1 | — | — |
| `walk` | 1.5 | evet | 1 | — | — |
| `trot` | 0.9333 | evet | 1 | — | — |
| `run` | 0.7333 | evet | 1 | — | — |
| `sprint` | 0.5667 | evet | 1 | — | — |
| `turn` | 1 | hayır | 1 | idle | — |
| `backstep` | 1 | hayır | 1 | idle | — |
| `sidestep` | 0.9333 | hayır | 1 | idle | — |
| `hurt` | 0.6667 | hayır | 1 | idle | — |
| `stagger` | 1.8 | hayır | 1 | idle | — |
| `sword_slash_horizontal` | 1.6 | hayır | 1 | idle | windup 0, slash_start 0.7, impact 0.8333, slash_end 0.9333, recovery 1.1333 |
| `sword_slash_reverse` | 1.7 | hayır | 1 | idle | windup 0, slash_start 0.7333, impact 0.8667, slash_end 1.0333, recovery 1.2 |
| `sword_slash_vertical` | 2.1 | hayır | 1 | idle | windup 0, slash_start 1.0333, impact 1.2333, slash_end 1.3, recovery 1.5667 |
| `sword_double_combo` | 2.4 | hayır | 1 | idle | windup 0, slash_start 0.5, impact_1 0.6667, impact_2 1.3333, slash_end 1.4667, recovery 1.6667 |
| `sword_triple_combo` | 3.4 | hayır | 1 | idle | windup 0, slash_start 0.5333, impact_1 0.6667, impact_2 1.2333, impact_3 2.3333, slash_end 2.4, recovery 2.7667 |
| `sword_spin_360` | 2.3 | hayır | 1 | idle | windup 0, slash_start 0.7333, impact_1 1, impact_2 1.2667, slash_end 1.4667, recovery 1.7333 |
| `sword_dash_slash` | 2 | hayır | 1 | idle | windup 0, slash_start 0.7333, launch 0.7667, impact 1, landing 1.1333, slash_end 1.1667, recovery 1.4667 |
| `sword_leap_slash` | 2.6 | hayır | 1 | idle | windup 0, launch 0.7, slash_start 1.3, impact 1.5667, landing 1.5667, slash_end 1.6667, recovery 2.0333 |
| `sword_uppercut` | 1.8 | hayır | 1 | idle | windup 0, slash_start 0.7, impact 0.8667, slash_end 1.1, recovery 1.4667 |
| `sword_ground_slam` | 2.8 | hayır | 1 | idle | windup 0, slash_start 1.3333, impact 1.5, ground_impact 1.5, slash_end 1.5667, recovery 2.2 |
| `sword_drag_charge` | 3.3 | hayır | 1 | idle | windup 0, launch 0.5, drag_start 0.6, drag_end 2.1667, slash_start 2.2333, impact 2.4, slash_end 2.5333, recovery 2.7667 |
| `paw_swipe` | 1.3 | hayır | 1 | idle | windup 0, slash_start 0.5667, impact 0.6667, slash_end 0.7667, recovery 0.9 |
| `double_paw_swipe` | 2 | hayır | 1 | idle | windup 0, slash_start 0.4667, impact_1 0.6, impact_2 1.1, slash_end 1.1667, recovery 1.4 |
| `body_charge` | 2.2 | hayır | 1 | idle | windup 0, launch 0.6667, impact 0.9667, recovery 1.3 |
| `tail_sweep` | 1.9 | hayır | 1 | idle | windup 0, slash_start 0.7333, impact 0.9333, slash_end 1.1, recovery 1.3333 |
| `predator_leap` | 1.5 | hayır | 1 | predator_landing | windup 0, launch 0.8333, recovery 1.4 |
| `predator_landing` | 1.4 | hayır | 1 | idle | windup 0, impact 0.3333, landing 0.3333, recovery 0.8667 |
| `intro` | 6.4 | hayır | 1 | idle | sword_grab 3.4667, sword_draw 4, windup 4.1, slash_start 4.2, slash_end 4.5333, intro_complete 6.4 |
| `howl` | 3.4 | hayır | 1 | idle | windup 0, howl_start 1, howl_end 2.5, recovery 2.8667 |
| `enrage` | 2.8 | hayır | 1 | idle | windup 0, roar_start 0.5, roar_end 1.5, impact 2.0333, recovery 2.3333 |
| `phase2_transition` | 6 | hayır | 2 | phase2_idle | windup 0, roar_start 3, roar_end 4.2, impact 4.8333, phase2_start 5.3, recovery 5.3 |
| `phase2_idle` | 1.6 | evet | 2 | — | — |
| `phase2_run` | 0.6 | evet | 2 | — | — |
| `berserk_combo` | 3.6 | hayır | 2 | phase2_idle | windup 0, slash_start 0.4333, impact_1 0.5333, impact_2 0.9, impact_3 1.4333, ground_impact 1.4333, impact_4 2.0333, slash_end 2.3667, recovery 2.6667 |
| `berserk_spin` | 3.2 | hayır | 2 | phase2_idle | windup 0, launch 0.7333, slash_start 0.7333, impact_1 0.9333, impact_2 1.3333, impact_3 1.8333, impact_4 2.1333, landing 2.1667, slash_end 2.2333, recovery 2.6 |
| `exhausted` | 2.6 | evet | 2 | — | — |
| `wounded_idle` | 2.8 | evet | 2 | — | — |
| `wounded_walk` | 2.2 | evet | 2 | — | — |
| `wounded_slash` | 2.8 | hayır | 2 | wounded_idle | windup 0, slash_start 1.2333, impact 1.4, slash_end 1.5333, recovery 1.7333 |
| `death` | 5.2 | hayır | 2 | — | knee_impact 2.4, weapon_drop 3, body_impact 4.2667, death_complete 5.2 |

## Savaş mekaniği görevi için notlar
- Kök X/Z oynatıcıda sabittir: atılma ve sıçrama mesafesini fizik vermelidir. Klip içindeki yükselme (by) yalnız görseldir.
- `turn` klibi 180° dönmüş biter; oyun klip sonunda yönü (`face`) çevirmelidir, yoksa `idle`'a geçerken geri döner.
- `predator_leap` havada biter ve `predator_landing` ile sürer.
- Çizim alanı büyük (14,4 × 10 m ≈ 533 × 370 px); kılıç ve sıçramalar kırpılmasın diye.
- `patrolSpeed` 42 px/s yürüyüş adımına göre ayarlandı. `trot`, `run`, `sprint` için hızlar belirlenmedi.

## Bilinen kusurlar
- Low-poly ve tek parça kaynakta derin adımlarda (`sprint`, `phase2_run`, `predator_landing`) kalça ve arka bacak çevresinde yer yer esneme ve sivri tüy parçaları görülüyor.
- Kılıç fizik olarak çarpışmaz: bazı saldırı karelerinde namlu yeleye veya göğse sürtünür/kesişir. Zemine yakın vuruşlarda namlunun yere gömülmemesi için kılıç ağız içinde döner.
- Ön ve arka patilerde kamera açısından dolayı yakın taraftakiler zemin çizgisinin biraz altında görünür.
- Sola dönüş aynalamadır; kılıç görünürde diğer yana geçer.
- `howl` sırasında baş yukarıdayken kılıç yüzün önünden geçer gibi görünür.

## Lisans
- Kurt: "Low Poly Wolf animal 3d model free", iRahulRajput, **CC-BY-4.0**.
- Kılıç: "Sword of Artorias", Samize, **CC-BY-NC-SA-4.0**. **Ticari kullanıma kapalıdır**; oyun satılacak veya gelir getirecekse kılıç değiştirilmeli ya da izin alınmalıdır. Kılıç ayrıca FromSoftware'in Dark Souls tasarımına dayanan bir hayran modelidir; yükleyenin lisansı bu tasarım üzerinde hak vermez.
- Atıflar `sir_woof_LICENSE.txt` dosyasında ve GLB `asset.extras` alanında.

## Kontroller (gerçek sonuçlar)
- `npm test`: 144 geçti, 0 kaldı (1'i yeni). Testte görülen Nalenia GLB yükleme uyarıları mevcut testlerden gelir (Node ortamında URL çözülemiyor).
- `npm run build`, `npm run build:dev`: başarılı.
- Yazılım WebGL'li Chromium: gerçek F2 panelinde 40 klibin her biri seçildi ve çizildiği görüldü, sayfa hatası yok; anchor gösterimi ve test sahnesi görüldü. İlk animasyon geçişinde her klipten 6 kare gözle incelendi; sonraki düzeltmelerden sonra yalnız etkilenen kliplerden örnek karelere bakıldı. Betikler depoya eklenmedi.
- `tests/*.py` tarayıcı testleri yerelde çalıştırılmadı.

## Doğrulanmayanlar
Kliplerin hareket halinde akıcılığı ve ağırlık hissi, gerçek GPU/mobil FPS, canlı Cloudflare yayını.
