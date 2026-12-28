# Rapor — Ölü General (Korvaden) 3D model, rig ve animasyon

Tarih: 27 Aralık 2026 (ortam tarihi) · Taban: `main` d43be3e · Branch: `claude/dead-general-rig3d`

Kapsam: model, rig, 70 klip, anchor/event, F2 önizleme. Savaş AI'ı, hasar, faz mekanikleri ve hikâye yapılmadı; diğer bosslar ve Radanan bağlantıları değişmedi.

## Model dosyaları
| Dosya | Bayt | Üçgen | İçerik |
|---|---|---|---|
| `assets/models/dead_general.glb` | 12.206.824 | ~187.500 | gövde (169.581) + iki balta, doku, 43 kemik, 70 klip |
| `assets/models/dead_general_axe_left.glb` | 3.277.652 | 8.961 | `idle`, `spin` |
| `assets/models/dead_general_axe_right.glb` | 3.275.940 | 8.975 | `idle`, `spin` |

- Kaynak: USDZ, ~1,29 milyon üçgen, tek 2048² doku, iskelet yok. Boy 2,7 m (boynuz ucuna kadar). Doku aynen kullanıldı.
- Lisans CC-BY-4.0, "6" (Atahan3D): `assets/models/dead_general_LICENSE.txt`. Bu dosya `dist/` içine kopyalanmaz; atıf oyunda ya da sitede ayrıca gösterilmeli.
- Yapılan değişiklikler: sadeleştirme, baltaların kesilip ayrılması, elin içinde kalan sap kısmının baltanın kendi sapından kopyalanarak tamamlanması, pelerin/bacak/kalça temaslarında topolojinin ayrılması, rig, animasyon. Görüntüleyicide `emissive: DG_Painted 0.3` (koyu sahnede okunurluk).
- İki balta geometrik olarak farklı olduğu için iki ayrı GLB var.

## Rig
Bind pozu modelin kendi duruşudur (T-pose'a çevrilmedi). root, pelvis, spine, chest, neck, head; her yanda clavicle, shoulder, pauldron (üst kolu kısmen izler), elbow, hand, fingers_1, fingers_2, thumb_1, hip, knee, foot; pelerin 3×4; tabard 2; `grab_anchor`. Baltalar `weapon_left/right` adlı, skin'siz ayrı mesh'ler; el kemiğinin çocuğu.

## Anchorlar
`root ground head chest grab_anchor throw_origin` ve `left_/right_` için `shoulder elbow hand fist foot axe_handle axe_blade axe_tip axe_pivot`.

## Bağımsız baltaların kullanımı
1. `release_left` / `release_right` eventinde (`phase2_transition` 1,8 s) `left_axe_pivot` ve `axe_handle → axe_tip` yönünü `anchor3d` ile oku.
2. `actor.hidden3d`'ye `weapon_left` / `weapon_right` ekle. **Bu yapılmazsa klip eldeki baltanın uçuşunu çizmeye devam eder** ve aynı balta iki kez görünür.
3. `rig3d: "dead_general_axe_left"` olan ayrı bir aktör oluştur. Origin baltanın pivotudur: konum `actor.x/y`, dönüş tuvalde origin çevresinde; `spin` klibi kendi ekseninde dönüş verir. Sap +Y, bıçak +Z.

Süzülme, hücum, dikey/çapraz saldırı, geri çekilme ve düşme rijit konum/dönüşle yapılabilir; bunlar için klip üretilmedi. Silahsız kliplerde eldeki baltalar kendiliğinden gizlidir.

## F2
`?sandbox` → F2 → 3D modeller → `dead_general`, `dead_general_axe_left`, `dead_general_axe_right`. Sağ/sol balta gizle-göster, ayır-geri al, anchor gösterimi; test sahnesi "Ölü General test sahnesi".

## Klipler
Root'un yatay hareketi motor tarafından sabitlenir; "Hız / yol" sütunu savaş kodunun uygulaması gereken değerdir.

| Klip | Süre (s) | Döngü | Görünüm | Sonraki | Eventler (s) | Hız / yol |
|---|---|---|---|---|---|---|
| `idle` | 3.2 | evet | silahlı | — | — | — |
| `combat_idle` | 2 | evet | silahlı | — | — | — |
| `walk` | 1.3 | evet | silahlı | — | footstep 0, footstep.2 0.65 | 0.97 m/s |
| `run` | 0.8 | evet | silahlı | — | footstep 0, footstep.2 0.4 | 3.59 m/s |
| `sprint` | 0.6 | evet | silahlı | — | footstep 0, footstep.2 0.3 | 7.03 m/s |
| `turn` | 0.8 | hayır | silahlı | `combat_idle` | — | — |
| `backstep` | 0.9 | hayır | silahlı | `combat_idle` | takeoff 0.18, land 0.62 | ileri -1.3 m |
| `sidestep` | 0.9 | hayır | silahlı | `combat_idle` | — | yan -0.9 m |
| `hurt` | 0.55 | hayır | silahlı | `combat_idle` | — | — |
| `stagger` | 1.6 | hayır | silahlı | `combat_idle` | — | ileri -0.6 m |
| `intro` | 3.6 | hayır | silahlı | `combat_idle` | intro_look 1.45, axe_clash 2.3 | — |
| `axe_right_slash` | 1.2 | hayır | silahlı | `combat_idle` | impact 0.58 | — |
| `axe_left_slash` | 1.25 | hayır | silahlı | `combat_idle` | impact 0.62 | — |
| `axe_reverse_slash` | 1.3 | hayır | silahlı | `combat_idle` | impact 0.62 | — |
| `axe_double_cross` | 1.6 | hayır | silahlı | `combat_idle` | impact 0.85 | — |
| `axe_overhead_slam` | 1.7 | hayır | silahlı | `combat_idle` | impact 0.95, ground_impact 0.95 | — |
| `axe_double_ground_slam` | 2.6 | hayır | silahlı | `combat_idle` | impact_1 0.8, ground_impact 0.8, impact_2 1.82, ground_impact.2 1.82 | — |
| `axe_triple_combo` | 2.6 | hayır | silahlı | `combat_idle` | impact_1 0.55, impact_2 1.15, impact_3 2, ground_impact 2 | — |
| `axe_four_hit_combo` | 3.2 | hayır | silahlı | `combat_idle` | impact_1 0.5, impact_2 1, impact_3 1.6, impact_4 2.5 | — |
| `axe_spin_360` | 1.6 | hayır | silahlı | `combat_idle` | impact_1 0.62, impact_2 0.9 | — |
| `axe_dash_attack` | 1.5 | hayır | silahlı | `combat_idle` | dash_start 0.28, impact 0.84, dash_end 0.98 | ileri 3.2 m |
| `axe_leap_attack` | 1.1 | hayır | silahlı | `axe_leap_impact` | takeoff 0.4, leap_apex 0.82 | ileri 2.5 m |
| `axe_leap_impact` | 1.2 | hayır | silahlı | `combat_idle` | impact 0.12, ground_impact 0.12 | ileri 3.0 m |
| `axe_uppercut` | 1.3 | hayır | silahlı | `combat_idle` | impact 0.62 | — |
| `axe_block_idle` | 1.6 | evet | silahlı | — | — | — |
| `axe_parry` | 0.9 | hayır | silahlı | `axe_block_idle` | parry_start 0.14, parry_contact 0.28, parry_end 0.58 | — |
| `axe_counterattack` | 1.1 | hayır | silahlı | `combat_idle` | impact_1 0.32, impact_2 0.54 | ileri 1.0 m |
| `axe_recovery` | 1.4 | hayır | silahlı | `combat_idle` | recovery 0.95 | — |
| `phase2_transition` | 3.6 | hayır | silahlı | `unarmed_idle` | transition_start 0.75, release_left 1.8, release_right 1.8, fists_clenched 2.55, fists_clash 2.85 | — |
| `unarmed_idle` | 1.4 | evet | silahsız | — | — | — |
| `unarmed_walk` | 1.15 | evet | silahsız | — | footstep 0, footstep.2 0.575 | 1.19 m/s |
| `unarmed_run` | 0.72 | evet | silahsız | — | footstep 0, footstep.2 0.36 | 4.57 m/s |
| `unarmed_sprint` | 0.54 | evet | silahsız | — | footstep 0, footstep.2 0.27 | 8.95 m/s |
| `unarmed_backstep` | 0.8 | hayır | silahsız | `unarmed_idle` | takeoff 0.14, land 0.54 | ileri -1.5 m |
| `unarmed_hurt` | 0.5 | hayır | silahsız | `unarmed_idle` | — | — |
| `unarmed_stagger` | 1.5 | hayır | silahsız | `unarmed_idle` | — | ileri -0.7 m |
| `punch_left` | 0.85 | hayır | silahsız | `unarmed_idle` | impact 0.38 | — |
| `punch_right` | 1.05 | hayır | silahsız | `unarmed_idle` | impact 0.5 | ileri 0.35 m |
| `punch_double_combo` | 1.4 | hayır | silahsız | `unarmed_idle` | impact_1 0.34, impact_2 0.76 | ileri 0.35 m |
| `punch_triple_combo` | 2 | hayır | silahsız | `unarmed_idle` | impact_1 0.34, impact_2 0.68, impact_3 1.3 | ileri 0.8 m |
| `punch_four_hit_combo` | 2.4 | hayır | silahsız | `unarmed_idle` | impact_1 0.3, impact_2 0.64, impact_3 1.04, impact_4 1.74, ground_impact 1.74 | ileri 0.95 m |
| `punch_uppercut` | 1.15 | hayır | silahsız | `unarmed_idle` | impact 0.54 | ileri 0.3 m |
| `double_fist_slam` | 1.7 | hayır | silahsız | `unarmed_idle` | impact 0.9, ground_impact 0.9 | — |
| `shoulder_charge` | 1.6 | hayır | silahsız | `unarmed_idle` | charge_start 0.34, impact 0.7, charge_end 0.95 | ileri 3.2 m |
| `elbow_strike` | 1 | hayır | silahsız | `unarmed_idle` | impact 0.42 | ileri 0.3 m |
| `kick` | 1.2 | hayır | silahsız | `unarmed_idle` | impact 0.55 | — |
| `unarmed_leap_attack` | 1 | hayır | silahsız | `unarmed_leap_impact` | takeoff 0.34, leap_apex 0.72 | ileri 2.6 m |
| `unarmed_leap_impact` | 1.1 | hayır | silahsız | `unarmed_idle` | impact 0.11, ground_impact 0.11 | ileri 3.1 m |
| `grab_windup` | 0.8 | hayır | silahsız | `grab_leap` | — | — |
| `grab_leap` | 0.7 | hayır | silahsız | `grab_attempt` | grab_launch 0.12 | ileri 2.0 m |
| `grab_attempt` | 0.5 | hayır | silahsız | — | grab_contact 0.2 | — |
| `grab_success` | 0.6 | hayır | silahsız | `grab_hold` | grab_lock 0.35 | — |
| `grab_hold` | 1.2 | evet | silahsız | — | — | — |
| `grab_crush` | 1.4 | hayır | silahsız | `grab_hold` | crush_impact 0.75 | — |
| `grab_throw` | 1.5 | hayır | silahsız | `grab_recovery` | grab_release 0.55, throw_impact 1.05 | — |
| `grab_miss` | 1.4 | hayır | silahsız | `grab_recovery` | grab_whiff 0.45, stumble 0.8 | ileri 1.0 m |
| `grab_recovery` | 1 | hayır | silahsız | `unarmed_idle` | recovery 0.8 | — |
| `rage_transition` | 2.8 | hayır | silahsız | `rage_idle` | knee_impact 0.55, rage_start 1.45, roar_start 2.15 | — |
| `rage_roar` | 2 | hayır | silahsız | `rage_idle` | roar_start 0.6, roar_end 1.45 | — |
| `rage_idle` | 1 | evet | silahsız | — | — | — |
| `rage_run` | 0.64 | evet | silahsız | — | footstep 0, footstep.2 0.32 | 5.64 m/s |
| `rage_sprint` | 0.48 | evet | silahsız | — | footstep 0, footstep.2 0.24 | 11.53 m/s |
| `rage_punch_combo` | 2.2 | hayır | silahsız | `rage_idle` | impact_1 0.27, impact_2 0.51, impact_3 0.77, impact_4 1.05, impact_5 1.55, ground_impact 1.55 | ileri 1.7 m |
| `rage_double_fist_slam` | 1.4 | hayır | silahsız | `rage_idle` | impact 0.68, ground_impact 0.68 | ileri 0.6 m |
| `rage_charge` | 1.4 | hayır | silahsız | `rage_idle` | charge_start 0.24, impact 0.6, charge_end 0.9 | ileri 4.4 m |
| `rage_grab_leap` | 0.9 | hayır | silahsız | `rage_grab_crush` | grab_launch 0.3, grab_contact 0.82 | ileri 3.2 m |
| `rage_grab_crush` | 1.6 | hayır | silahsız | `rage_idle` | crush_impact 0.4, crush_impact.2 0.8, crush_impact.3 1.25, grab_lock 1.25 | — |
| `rage_exhaustion` | 2.5 | hayır | silahsız | `death_kneel` | exhaustion_start 0.35 | ileri -0.1 m |
| `death_kneel` | 1.8 | hayır | silahsız | `death_collapse` | knee_impact 0.55, knee_impact.2 1.25 | — |
| `death_collapse` | 2.6 | hayır | silahsız | — | body_impact 1.55, death_complete 2.6 | — |

## Değişen dosyalar
- Yeni: üç GLB, lisans metni, `game/packs/rig3d.dead_general.json` (tür ve test sahnesi de burada; `rig3d-test.json` değişmedi), bu rapor.
- Ortak: `engine/rig3d.js`, `engine/rig3d-view.js` (parça gizleme), `editor/rig3d.js` (balta kontrolleri), `tests/rig3d.test.js` (2 test), `docs/ASSET_SPEC.md`. Paralel Sir Woof / Petyr Daelish branch'leri aynı dosyalara dokunursa çakışma burada olur.

## Kontroller (gerçek sonuçlar)
- `npm test` (Node 22; CI Node 24): 145 geçti, 0 kaldı. `npm run build`: başarılı.
- `tests/manager_browser.py`, `tests/lacrimosa_combat_browser.py`: geçti.
- `tests/browser.py`: **başarısız** (`sema_browser.py` içinde 30 s zaman aşımı). Değişiklik içermeyen `main` kopyasında da aynı hata alındı. CI sonucu görülmedi.
- Chromium (yazılım WebGL): F2'de 70 klip seçildi, anchor gösterimi, balta ayırma, geçiş ve ayrı balta modeli ekran görüntüsüyle bakıldı.
- Klipler ayrıca GLB geri okunarak kare kare (durağan görüntü) incelendi; her klip aynı ayrıntıda incelenmedi.

## Bilinen sorunlar ve doğrulanmayanlar
- Hareket halinde akıcılık, ağırlık hissi, ayak kayması, gerçek GPU/mobil performansı doğrulanmadı.
- Yumruklar kaynakta kapalı ve birleşik: parmaklar iki grup + başparmak; yakalamada "açık el" sınırlı.
- Kaynak tek parça olduğu için pelerin, etek ve kalçada ayırma yerlerinde küçük boşluk veya kopuk parçacık görülebilir.
- Zırh iç içe geçmesi uç pozlarda (sarılma, yere vuruş) tamamen engellenmedi.
- Diz çökme ve yığılmada bazı noktalar zeminin yaklaşık 10–20 cm altına iner; balta bıçakları yere vuruşlarda zemine girer.
- Saldırı adımlarında ayaklar zemine kilitli değildir.
- Sola dönüş aynalamadır; iki balta görünürde el değiştirir.
- `turn` arkaya dönük başlayıp öne döner: yön çevrildikten sonra oynatılmalıdır.
- Üretim betikleri depoya eklenmedi.

## Main eşitlemesi (28 Aralık 2026)
Bu bölüm yukarıdaki "Taban" ve "Kontroller" bilgilerini günceller.

- Branch git bundle'dan aktarıldı (commit `98f6af8`) ve `main` 14f2dba (Sir Woof #29, Petyr Daelish #30) ile merge edildi.
- Çakışmalar: `docs/ASSET_SPEC.md` ve `tests/rig3d.test.js`. İki tarafın eklemeleri de korundu.
- Üç Ölü General GLB'si, lisans metni ve paket bundle'daki blob'larla aynı. GLB'ler `dist/assets/models/` içine de aynen kopyalanıyor. Rig ve animasyonlar yeniden üretilmedi.
- `npm test` (Node 22.24.0): 149 geçti, 0 kaldı. `npm run build`: başarılı (399 manifest girdisi).
- Tarayıcı testleri bu eşitlemede yerelde çalıştırılmadı.
- PR: #32. CI `verify` (f262e1e): **başarılı** — `npm test`, `build`, `build:dev` ve tarayıcı akışları (`tests/browser.py` dahil). Yukarıda 27 Aralık için kaydedilen `browser.py` zaman aşımı CI'da görülmedi.
