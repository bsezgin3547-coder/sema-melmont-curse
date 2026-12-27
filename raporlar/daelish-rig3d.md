# Petyr Daelish savaş formu: 3D model, rig ve animasyon

- Tarih: 2026-12-27
- Branch: `claude/daelish-rig3d` (taban: `d43be3e`)

## Görev
Yüklenen Witch-king of Angmar modelinden Daelish'in zırhlı savaş formunu hazırlamak: rig, 59 animasyon, anchor ve event noktaları, tek GLB, F2 3D model önizlemesi. İnsan formu, boss AI, HP, hasar, faz sistemi, büyü efektleri ve hikâye bağlantısı kapsam dışı.

## Değişen dosyalar
Hepsi yeni dosya; mevcut hiçbir dosya (motor, diğer boss paketleri, `rig3d-test.json` dahil) değiştirilmedi.

- `assets/models/petyr_daelish.glb` (14.732.616 bayt, 59 klip, 78 düğümlük iskelet, 109.030 üçgen, gömülü dokular)
- `assets/models/daelish_LICENSE.txt`
- `game/packs/rig3d.petyr_daelish.json` (rig, klip/event tablosu, npc tipi, `rig3d.petyr_daelish` test sahnesi)
- `tests/daelish.test.js`
- `tools/daelish/` (üretim betikleri, kaynak `.usdz` ve lisansı)

## Dönüşüm
- Ortamda Blender yoktu; `.usdz` içindeki USD ikili dosyası depodaki Python okuyucusuyla çözüldü ve GLB yazıldı. Yeni çalışma zamanı bağımlılığı yok.
- Renk ve normal dokuları kaynak JPEG baytlarıyla aynen kullanıldı; roughness, metallic ve occlusion tek dokuda birleştirildi (JPEG kalite 88). Poligon azaltma yapılmadı.
- Önizlemelerde geometri veya materyal kaybı görülmedi. 49 MB'lık orijinal GLB elde olmadığı için onunla birebir karşılaştırma yapılmadı.
- Aynı kaynaktan yeniden üretilen GLB ve paket, depodakilerle bayt bayt aynı.

## Kararlar
- Ölçek: ayaklar `y=0`, miğfer sivrisine yaklaşık 2,95 m; model +Z'ye bakar.
- Sağ elde kılıç, sol elde zincirli gürz; ayrı `weapon_R` / `weapon_L` kontrol kemikleri.
- Yardımcı kemikler: etek/pelerin 6 sütun × 3, kol örtüleri, omuzluklar, parmaklar, gürz zinciri. Kumaş ve zincir hareketi kliplere pişirildi (çalışma zamanı fiziği yok).
- `helmet_equip`: miğfer ayrı mesh ve altında kapüşon tam olduğu için gerçek miğfer takma hareketi var. Ayrı insan modeli yok.
- Yakalama ve büyü kliplerinde gürz kemere asılır, ilgili dizinin sonunda ele döner.
- Dizi klipleri: `grab_start` → `grab_hold` → `grab_crush`/`grab_throw`; `soul_drain_start` → `loop` → `end`; `weapon_leap_attack` havada biter, `weapon_leap_impact` sürdürür; `ultimate_charge` → `release` → `recovery`.
- İstenenlere ek olarak `flail_head` anchor'ı ve `windup_2`, `impact_2`, `drag_start`, `cast_pulse` gibi ek eventler var.
- İçerik ayrı pakette tutuldu; paralel yürüyen diğer boss çalışmasıyla aynı dosyaya dokunulmadı.
- Önizleme sayısal değerleri (ölçek, kamera, ışık, devriye hızı) pakette ayarlanabilir.

## Eksikler ve sınırlar
- Kaynakta cübbe altında bacak gövdesi yok, yalnız zırhlı çizmeler var. Yüksek diz ve sıçrama pozlarında çizmeler kopuk görünebilir.
- Uzun cübbe bacakları örttüğü için yürüyüş oyun ölçeğinde sakin okunur.
- Zırh ve kumaş iç içe geçmeleri tümüyle giderilmedi (ağırlıklandırma prosedürel).
- `helmet_equip` (miğfersiz) ve `intro` (diz çökmüş) `idle`'dan farklı pozla başlar. `turn` arkası dönük başlar (180°).
- `teleport_out`/`teleport_in` yalnız gövdeyi ölçekleyerek daralma/açılma yapar; efekt yok.
- Saplanan kılıcın ucu zemine hafifçe girer.
- Canlı oynanışta ve gerçek GPU'da kullanıcı kontrolü yapılmadı.

## Lisans
"Lord of the Rings The Witch-king of Angmar", AndreOrla, Sketchfab, CC BY 4.0 (bilgi `.usdz` üst verisinden). Atıf `assets/models/daelish_LICENSE.txt` içinde. Lisans yükleyenin modelini kapsar; karakterin kendisi Yüzüklerin Efendisi'ne aittir, ticari yayında ayrıca değerlendirilmelidir.

## Testler
Geçenler:
- `npm test`: 146/146 (yeni `tests/daelish.test.js` içindeki 3 test dahil).
- `npm run build`: başarılı, 393 manifest girdisi.
- Chromium (başsız, yazılım WebGL), geçici betik: `?sandbox` → F2 → 3D modeller → `petyr_daelish`; 59 klip tek tek seçildi, anchor gösterimi, yön değiştirme ve test sahnesi denendi, sayfa/konsol hatası yok.
- Son GLB'den 59 klibin 6'şar karesi çizilip gözle incelendi.

İlk denemede başarısız olup düzeltilen: `npm test` 143/144 (yeni test dosyasında hatalı import).

Çalıştırılmayan: `tests/*_browser.py` betikleri (motor ve editör kodu değişmedi).
