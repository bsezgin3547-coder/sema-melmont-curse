# Rapor — Three.js ile 3D karakter desteği (Aşama 1)

Görev: `gorevler/threejs-rig3d.md` · Tarih: 2026-12-26 · Branch: `claude/threejs-rig3d`

## F2 kullanımı
1. Geliştirme sürümü (`npm run dev`) → `?sandbox` → **F2** → **3D modeller**.
2. Model ve animasyon (25 klip) seç. **Baştan oynat**, **Duraklat / sürdür**, **Yön değiştir**, **Hız** (0–4], **Anchor göster**. Son event adı ve anchor'ı önizlemenin altında yazar. Klip değiştirmek crossfade ile olur.
3. **3D test sahnesine git**: Sema, Veba Doktoru ve uzakta bir ghoul. **Seçili klibi sahnede oynat** ve **devriye aç / kapat** sahnedeki modele uygulanır. Anchor gösterimi sahnede de geçerlidir.

## Değişen dosyalar
- Yeni: `engine/rig3d.js`, `engine/rig3d-view.js`, `engine/vendor/three/`, `editor/rig3d.js`, `tools/convert-rig3d.js`, `game/packs/rig3d.plague_doctor.json`, `game/packs/rig3d-test.json`, `assets/models/plague_doctor.glb` (4,7 MB), `tests/rig3d.test.js`.
- Ortak: `engine/{packs,validate,world}.js`, `game/draw.js`, `editor/panel.js`, `tools/{build,manifest,server}.js`, `docs/{ASSET_SPEC,DECISIONS}.md`.

## Teknik kararlar
- Three.js r188 yerel kopya (etiket commit'i `ef8cc64`); yalnız import yolları değişti. İlk 3D karakterde yüklenir.
- Ortak saydam WebGL tuvali; karakter başına çiz ve 2D tuvale kopyala. Aynı rig'in kopyaları tek modeli paylaşır.
- Poz her çizimde simülasyon saatinden kurulur; oyun durunca animasyon durur.
- Eventler mevcut `advance()` ile işlenir ve `{kind:"animation", target, actor, clip, anchor, at}` olarak olay kuyruğuna girer. Henüz tüketen bir mekanik yok.
- `anchor3d(data, actor, ad)` dünya koordinatı verir.
- Ölçek 37 px/m (model 2 m ≈ 74 px; Sema 60 px). Ayarlanabilir varsayılandır. Kamera `camera_lighting.json` ile, ışıklar paketin `preview.html` değerleriyle aynıdır.
- Kaynak `.blend`, önizleme ve ayrı doku dosyaları depoya alınmadı (dokular GLB içinde).

## Sınırlamalar
- 3D karakter düz bir katman olarak çizilir: 2D nesneler tamamen önünde ya da arkasında kalır, içinden geçemez.
- `view` alanından (5,2 × 4,2 m) taşan parça kırpılır.
- Sola dönüş aynalamadır; asa görünürde diğer ele geçer (anchor konumları görüntüyle uyumludur).
- Oyuncu ve `brain` düşmanlarının durumları 3D kliplere bağlanmadı; şimdilik yalnız duruş/hareket ve elle seçim var. Sema 3D dönüşümü ve boss için bu eşleme gerekecek.
- Model yüklenene kadar anchor `null` döner ve yer tutucu kutu görünür.
- Asa/şişe görünürlüğü GLB kliplerine gömülüdür; `equipment_changes` ayrıca uygulanmaz. Faz II'de asa gizli olduğu için `staff_*` anchor'ları anlamlı değildir. Yerde kalan asa/şişe, klip değişince kaybolur.
- Kaybolma, zehir, mermi gibi efektler yok (kapsam dışı).
- Performans: kare başına karakter başına bir WebGL çizimi ve bir 2D kopya. Gerçek GPU'da FPS ölçülmedi. Three.js küçültülmemiş yaklaşık 2,2 MB'dır.

## Testler (gerçek sonuçlar)
- `npm test`: 108 geçti, 0 kaldı (5'i yeni).
- `npm run build`, `build:dev`, `build:cloudflare`: başarılı.
- `tests/browser.py`, `tests/manager_browser.py`, `tests/lacrimosa_combat_browser.py`: geçti (yerel Chromium).
- Yazılım WebGL'li Chromium'da elle betik: 25 klip F2'de seçildi, seçili kareler paket görseliyle karşılaştırıldı; test sahnesi, devriye, yön değişimi ve GLB engellenince kutuya düşme görüldü. Bu betik CI'a eklenmedi.

## Doğrulanmayanlar
Gerçek oynanış, gerçek GPU/mobil/gamepad, WebGL bağlam kaybı ve canlı Cloudflare yayını.
