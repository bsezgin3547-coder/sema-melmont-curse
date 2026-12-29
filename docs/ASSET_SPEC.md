# İçerik ve kayıt sözleşmeleri

## Ortak kurallar

UTF-8 JSON kullan. Her içerik kaydında pozitif tamsayı `schemaVersion`, sabit ve benzersiz `id` ile `type` bulunur. Kimlikler küçük Latin harfiyle başlar, devamında küçük harf, rakam, nokta, alt çizgi ve tire kullanılabilir. Görünen ad değişince kimlik değişmez. İlişkiler kimlikle kurulur. Dosya yolları proje köküne göre, büyük/küçük harfe duyarlı ve / ayrımlıdır. Mutlak yol ve üst dizine çıkış reddedilir.

Konumlar [x,y] biçimindedir. Başlangıç sol üst, sağ ve aşağı pozitiftir. Dünya ve kaynak görsel ölçüleri piksel, süre saniye, hız piksel/saniye, açı saat yönünde derecedir. Sayılar sonlu olmalıdır. Dikdörtgen [x,y,genişlik,yükseklik] kullanır ve boyutlar pozitiftir. Zaman penceresi başlangıcı dahil, bitişi hariçtir.

## Keşif ve doğrulama

Geliştirme ve build aracı game/ ve assets/ altındaki tanımları tarar. Kimliğe göre sıralı manifest girdisi id, type, schemaVersion ve path taşır. Aynı girdiler aynı manifesti üretir. Tarayıcı sadece manifest ve işaret ettiği dosyaları ister. Kaynak çizimleri, reference/ ve geliştirme ayarları dağıtıma girmez.

Önce sürüm, zorunlu alan, tür ve aralık, sonra kimlik tekrarı ve çapraz referans kontrol edilir. Hata tanılarına dosya, alan yolu, kimlik ve neden eklenir. Bilinmeyen hedef harita gibi yapısal kusurlar aktarımı durdurur. Eksik görsel kimliği veya dosyası uyarı ve etiketli kutu, eksik ses sessiz oynatma üretir. Medya hataları geometriyi ve olay saatini değiştirmez.

## Görseller ve klipler

Kaynakta #FF00FF magenta fon kullanılabilir. Dışa aktarımda fonu alfaya dönüştür, kenarları açık ve koyu zeminde denetle. Oyun transparan PNG veya WebP kullanır. Portre (portrait) karakter, taraf ve duyguya göre seçilir. Sinematik (cinematic) görseli kadraj ve pan/zoom anahtarlarına bağlanır. Bu türler dünya sprite’larından ayrıdır.

Aşağıdaki örnek biçimi gösterir. Kimlikler ve sayılar test verisidir.

```json
{
  "schemaVersion": 1,
  "id": "clip.sample",
  "type": "spriteSheet",
  "image": "image.sample",
  "fps": 12,
  "scale": 1,
  "loop": false,
  "frames": [
    {"rect": [0, 0, 64, 64], "pivot": [32, 48], "foot": [32, 62]},
    {"rect": [64, 0, 64, 64], "pivot": [32, 48], "foot": [32, 62]}
  ],
  "events": [
    {"id": "release", "time": 0.1, "kind": "projectile", "anchor": "mouth", "target": "projectile.sample"}
  ],
  "anchors": {"mouth": [48, 20]}
}
```

rect kaynak atlas içinde kalır. Pivot, ayak ve anchor kareye yereldir. Ayak dünya konumuna hizalanır. FPS ve ölçek pozitiftir. Frame sequence her karede ayrı image taşır. Sabit FPS’te süre kare sayısı / FPS’tir. Olay kimliği klip içinde benzersizdir. time için 0 ≤ time < klip süresi koşulu geçerlidir. kind için [A01](ENGINE_SPEC.md) listesini kullan. Hedef ve anchor gerektiren olayların bağlantıları çözülmelidir.

## Rig ve savaş verisi

- Rig bones dizisinde id, parent (kökte null), yerel position, rotation ve scale bulunur. Döngü veya kayıp ebeveyn reddedilir. Parça bone, image, pivot, transform, drawOrder, slot, variant ve isteğe bağlı colorMask taşır. Maske görüntüyle aynı ölçüdedir. Baked pozlar zaman damgalı parça dönüşümlerini saklar.
- Gövde varlık köküne bağlıdır. hitbox ve hurtbox kayıtları yerel rect, başlangıç, bitiş ve hedef grubu taşır. Görsel kırpma bunları değiştirmez. Mermide yön, hız, gravity, lifetime, çarpışma filtresi, impactEffect ve isteğe bağlı alan tanımı bulunur. Alan süre ve hasar aralığı pozitiftir.
- Varlık türü components ile görünüm ve davranış profillerine bağlanır. Profil başlangıç durumu, durumlar ve sıralı koşul/hedef geçişleri içerir. Koşullar izinli veri işlemleridir. JSON içinde çalıştırılabilir kod bulunmaz.

## Harita ve anlatı

- Harita bounds, layers, geometry, spawns, doors, grapples, triggers ve entities dizileri veya alanlarını taşır. Katmanda görsel, z ve parallax bulunur. Geometride solid dikdörtgen, slope uç noktaları veya oneWay üst kenarı kullanılır. Kapıda targetMap ve targetSpawn birlikte doğrulanır. Trigger alanı rect ve olay kimliği taşır.
- Diyalog startNode ve nodes içerir. Düğümde id, speaker, emotion, portrait, textTr, isteğe bağlı textJa ve audio, ardından choices veya next ya da açık bitiş bulunur. Seçenek tone, koşul, sonuç ve hedef düğüm taşır. Ton değerleri normal, aggressive ve sarcastic. Görev stages içinde hedef olayını, gereken miktarı, koşulu, sonraki aşamayı veya bitiş ödülünü tanımlar. Ulaşılamayan düğüm uyarılır, kopuk bağ reddedilir.

## Ses ve geliştirme servisi

Hazır ses kaydı path, group ve loop taşır. Hedef tarayıcıda çözümleme ve ses seviyesi kontrol edilir. Seslendirme için karaktere voiceId, satıra textJa, textTr ve generate seçimi bağlanır. Seçili satırda Japonca metin veya Voice ID eksikse üretimi atla ve nedeni göster.

Yalnız geliştirme backend’i ElevenLabs anahtarını sunucu ortamından okur. Anahtar Git, log, kayıt, manifest ve istemci paketine girmez. Backend Voice ID, Japonca metin, model ve sıralanmış ayarların hash’iyle önbelleği kontrol eder. Eksikleri toplu üretme mevcut eşleşmeleri atlar. Açık yeniden üretim seçimi önbelleği aşar. Önizleme sonrası onaylanan dosya manifest için kaydedilir. Hatalı yanıt son sağlam sesi değiştirmez. Oyun servise bağlanmaz.

## Kayıt

Kayıt kökünde saveVersion, player (konum, can ve kaynaklar), inventory, equipment, quests (aşamalar, sayaçlar ve alınan ödüller), flags, world (harita, spawn ve keşif), wheel (deneyim, pozitif tür/değer/kilit, negatif sonuçlar ve kalan bastırma saniyesi), perks ve settings (giriş ve ses dahil) bulunur. Ruh puanı player içinde saklanır. Türetilen statlar yüklemede hesaplanır. Geçici F2 değerleri dışarıda kalır. [S01](ENGINE_SPEC.md) yükleme ve kurtarma sırasını belirler.
## Görev 02 uygulama profili

Yukarıdaki sözleşmeler hedef tasarımdır. Şu an yüklenen biçimin çalıştırılabilir örneği [project.json](../game/project.json), geçerlilik denetimi [validate.js](../engine/validate.js) içindedir.

- Proje kökünde schemaVersion 1, id ve type bulunur. İç kayıtların kimliği bulundukları sözlüğün anahtarıdır. start ve player ilk harita ve oyuncu türünü, wind mermi türünü seçer. settings pozitif sayısal ayarları taşır.
- maps içinde y aşağı yönlüdür. solid dört bileşenli dikdörtgen, oneWay [x,y,genişlik], slopes [solX,solY,sağX,sağY], grapples ve spawns [x,y], entities [tür,x,y] kullanır. Kapı x, y, target, spawn ve isteğe bağlı requires bayrağı alır. layers dizisindeki image ve parallax arka plan içindir. Sahne görünümü 960 × 540 birimdir.
- types içinde role, hp, w, h, color ve isteğe bağlı hurtbox tanımlanır. role değerleri player, enemy, npc. Düşmanlarda sight, range, speed, damage, delay ve isteğe bağlı retreat, idleTime, patrolTime, fly, spirit, shot, phases ve loot kullanılır. NPC için dialogue, nodes anahtarıdır.
- clips içinde frames, scale, fps ve sıralı events kullanılır. idle ve attack ana kliplerdir. Varlık idleClip veya attackClip seçebilir. Karede image atlası geçersiz kılar. Ayak ve pivot kareye yereldir. hit.rect oyuncunun ayaklarına göredir. projectile.anchor karedeki anchors içinden okunur, yoksa shots içindeki mouth ofseti kullanılır.
- rig.bones üstten alta sıralıdır. transform üçlüsü x, y ve derecedir. Parça z değeri çizim sırasıdır. variants ve varlık parts alanı slot seçer. colorMask ve tint alfa maskesini renklendirir. pose yerel, baked varlık köküne göre çözülmüş dönüşümleri taşır. waves içindeki axis sırasıyla 0, 1, 2 ile x, y ve açıyı seçer. rigs sözlüğü tür başına alternatif tanımlar alabilir.
- nodes seçimlerinde next, flag, requires, accept ve movie bağlantıları kullanılır. left ve right duygu anahtarlarını portre kimliğine bağlar. quests.stages olay türü, target, amount ve label içerir. Kayıt saveVersion 1 ile player, rpg, quests, flags, id, spawn, discovered ve settings alanlarını saklar. İlerleme ve envanter rpg içindedir.
- Manifest proje JSON’u ile assets/ ve game/ altındaki PNG, WebP, WAV ve MP3 dosyalarını tarar. Uzantısız dosya adı medyanın benzersiz kimliğidir. Kaynak çizimleri bu iki dizinin dışında tut. Örnekler dummy ve cut.

## Oyuncunun duruş ve koşu görünümü

Varlık tanımındaki `idleClip` sabit duruşu, isteğe bağlı `runClip` yatay yer değiştirme sırasında örneklenen döngüyü seçer. Her sabit adımda ölçülen hareket, döngünün zamanını ilerletir. Durmak veya sahneye girmek zamanı sıfırlar. Varsayılan `auto` görünümü oyuncunun hareket klibini örneklerken saldırı klibinin olay saati bağımsız ilerler.

Sema için yaklaşık 163 cm boyun dünya karşılığı mevcut 60 piksel yüksekliğe göre seçildi. Idle kaynağında görünür yükseklik 1408 pikseldir. Koşu atlasında tüm kareler 0,145 dünya pikseli/kaynak pikseli ölçeğini ve y=395 zemin çizgisini paylaşır. Böylece koşarken eğilen gövde ve havalanan ayak kaynak görseldeki yükseklik farklarını korur. Yatay pivot, değişen saç ve bacak genişliğinden bağımsız olarak yüzün ön kenarına göre hizalanır. Ayak noktası sprite çiziminin pivotudur.

## İçerik paketleri ve rig düşmanları

- `game/packs/*.json` kayıtları `schemaVersion` 1, `id`, `type: "pack"` ve isteğe bağlı `rigs`, `clips`, `types`, `shots` sözlükleri taşır. Aynı kimlik iki pakette tanımlanamaz. Proje dosyasındaki kayıt paketi geçersiz kılar.
- Anahtarlı klip `rig`, `duration`, `tracks`, `events` taşır ve `frames` istemez. `tracks[kemik]` `[x, y, açı]` kanallarıdır. Kanal sabit sayı veya `[zaman, değer, ...]` listesidir. `null` parçayı gizler. Ara değer doğrusaldır. `clipGround` zeminin altını kırpar, `hide` klip boyunca gizlenen slotlardır, `rootMove` klip süresince taşınan mesafedir.
- `brain` taşıyan düşman `anims`, `attacks`, `walkSpeed` alanlarıyla yönetilir. İsteğe bağlı alanlar `equipment`, `weapons`, `weaponSlot`, `guard`, `sever`, `burrow`, `split`, `shots`. Seçilmeyen ekipman slotu `off` listesindedir. Hasar saldırı klibinin `hit` olayında uygulanır.
- Eski rig paketleri `node tools/convert-rig.js <ölçek> <kimlik>=<klasör>/<rig.json> ...` ile dönüştürülür. Üretilen `rig.*.json` elle düzenlenmez. Denge değerleri `enemy-types.json` içindedir.

## Hikâye paketleri (Görev 008)

Örnek ve güncel biçim `game/packs/story.*.json` dosyalarıdır. Yeni bölüm, görev, diyalog veya sinematik JS değişikliği istemez.

- Paket bölümleri: `maps`, `nodes`, `quests`, `movies`, `scenes`, `speakers`, `values`, `types`. `story.start` ilk sahneyi seçer.
- `scenes[kimlik]`: `chapter`, `name`, `steps`, isteğe bağlı `next`. Kayıt konumu `{scene, step}` çiftidir; yayımlanmış sahnede adım eklemek veya sırasını değiştirmek eski kaydın konumunu kaydırır.
- Komutlar: `say`, `once`, `movie`, `pause`, `title`, `map`, `spawn`, `waitKill`, `interact`, `wait`, `quest`, `flag`, `give`, `take`, `purse`, `damage`, `heal`, `music`, `goto`, `ending`. Liste ve alanlar `engine/script.js` içindedir. `wait` dışındaki her komut `if` koşulu alabilir.
- Koşul: bayrak adı, `not`, `all`, `any`, `gold`, `at`, `x`, `quest`. `"$ad"` biçimli sayı `values.ad` değerini okur.
- `nodes`: `speakerId`, `speaker`, `textTr`, `textJa`, `audio`, `emotion`, `portrait`, `side`, `facing`, `next`, `else`, `if`, `do`, `choices`. Seçenek `text`, `next`, `requires`, `do`, `audio`, `textJa` alabilir.
- `{name}`, `{nameId}`, `{nameJa}` seçilen ada (Sema/セマ, Sera/セラ) çevrilir.
- `movies[kimlik].frames[]`: `id`, `image`, `seconds`, `pan`, `zoom`, `note`, `textTr`, `audio`.
- Kayıt `saveVersion` 2: `name`, `story`, `choices`, `music` ve `player.gold` eklendi. Sürüm 1 kayıtlar bu alanlar varsayılanla doldurularak okunur.
- Açılış artık başlık ekranıdır. Eski sandbox `?sandbox` adresiyle veya başlıktaki düğmeyle açılır.
- Asset kimlikleri [asset ihtiyaç listesinde](HIKAYE_ASSET_LISTESI.md) tutulur.

## Müzik

`assets/audio/music/{menu,idle,combat,boss,dungeon,cinematic,other}/` altındaki MP3, OGG ve WAV dosyaları build sırasında manifest'e `type: "music"` olarak yazılır. Dosya adı serbesttir. Klasörler yalnız düzen içindir, atama yapmaz.

`game/music.json`: `{ "schemaVersion": 1, "volume": 0–1, "loop": bool, "crossfade": saniye, "areas": { alan: ["boss/dosya.mp3"] } }`. Alan anahtarları `menu`, `idle`, `combat`, `boss`, `cinematic`, `region:<harita>`, `boss:<tip>`, `cinematic:<sinematik>`. Yollar müzik klasörüne göredir.

Öncelik sinematik > boss > combat > bölge > idle; ana menü yalnız `menu` çalar. Ataması veya dosyası olmayan alan bir alttakine düşer. Kabul: dosya ekleyip build almak kod değişikliği gerektirmez; eksik dosya hata vermez.

## Menü videosu ve yükleme ekranları

`assets/ui/menu/menu_video.mp4` manifest'e `type: "video"`, `assets/ui/loading/` altındaki PNG, JPG, JPEG ve WebP dosyaları `type: "loading"` olarak yazılır. Yükleme görsellerinde dosya adı serbesttir.

`game/loading.json`: `{ "schemaVersion": 1, "seconds": 0–30, "pool": ["dosya.png"], "areas": { alan: ["dosya.png"] } }`. Alan anahtarları `map:<harita>` ve `region:<bölge>`; bölge, harita kimliğinin ilk noktadan önceki kısmıdır. Sıra: harita, bölge, genel havuz, (havuz boşsa) tüm görseller.

## Ortak tuval pivotlu rigler

`tools/convert-rig.js <ölçek> <rigKimliği>=<klasör>/rig.json` komutu, rig ile aynı dizindeki `animations/*.json` dosyalarını okuyup PNG parçalarını manifest kimliklerine bağlar. `pivotTracks` yerel tuval koordinatlarında çalışır. Easing her anahtarın çıkışına uygulanır. Kemik dönüşümü üst kemiğin matrisini, mutlak pivotu ve flip eksenini içerir. `worldAnchor(rig, pose, name, placement)` sonucu verilen yerleştirme matrisinin koordinat sistemindedir. Oyun dünyası koordinatları için kamera uygulanmadan önceki matrisi kullanın.

`marker` eventleri kaynak adını ve saniye cinsinden zamanını taşır. Klip sonuna denk gelen marker da iletilir. `hideBones` doğrudan belirtilen kemiğin parçalarını gizler, çocuklarının pozunu korur. `groundClip` ve `clipMinX` tuval uzayında kırpılır. `front` ile öne taşınan parçalar ayrıca klibin `groundY` sınırına tabidir.

## Oyun manifesti (`game/games/<id>/game.json`)

| Alan | Açıklama |
| --- | --- |
| `schemaVersion: 1`, `type: "game"` | zorunlu |
| `id`, `title`, `description`, `version`, `cover` | kimlik ve tanıtım; `cover` görsel kimliği ya da `data:image/` |
| `engine` | gereken en düşük motor sürümü (şimdi 1.1) |
| `story` | `{ "source": "packs" }` ya da `{ "source": "txt", "files": [...], "start"? }` |
| `player`, `names`, `startMap`, `startGold`, `inventory` | başlangıç |
| `mechanics` | `{ "mask": false }`; yazılmayan açık. Liste: `engine/features.js` |
| `settings`, `overrides`, `content` | hareket ayarları; kütüphane kaydını bu oyun için değiştirme; oyuna özel yeni kayıtlar |
| `menu` | `{ "video", "image" }` asset kimlikleri; yazılmayan oyunda menü sade |
| `theme` | `{ "text", "accent", "background" }`, `#rrggbb` |
| `assets` | `[{ "type": "image\|audio\|music\|loading\|video", "file" }]`; dosya `game/games/<id>/assets/` altında. Aynı kimlikli ortak görsel/sesin yerine yalnız bu oyunda geçer (`ui-panel.png` gibi) |
| `libraryStory` | `"keep"`: ortak NPC replikleri, kapı koşulları ve ipuçları korunur (Melmont kopyaları). Yoksa nötrlenir |
| `ui`, `music`, `loading`, `saveKey` | bitiş başlığı/sandbox; `music.json` ve `loading.json` üzerine yazma (`shared: true` olmayan oyun ortak atamaları almaz); kayıt alanı |

Oynanabilir tip `hud: { portrait, mask, crop, maskCrop }` ve `settings` alabilir. Yeni komutlar: `encounter`, `item`, `var`; `waitKill.lose`; koşul `{ "var": ["ad", ">=", 2] }`; seçim `goto`.

Boss arenası: haritada `encounter.controller` (kayıt: `game/bosses/index.js`), `encounter.boss` (tip kimliği), `encounter.rigs`.

Paket (`ghost-game-package`, `game/package.js`): `manifest`, `files` (TXT), tam pakette `assets: { dosya: data URL }`. Dosya sınırı 25 MB, toplam 80 MB; uzantı ile veri türü uyuşmalı.

Kabul: Melmont birleşik verisi eskisiyle aynıdır; iki oyunun kaydı ayrıdır; hatalı TXT çalışan oyunu değiştirmez (`tests/game.test.js`, `tests/manager_browser.py`).

Lacrimosa denetleyicisinde `encounter.preset` ortak ayarların alındığı arena kimliğidir. Yerel alanlar bu değerleri geçersiz kılar. `phase3Ratio` son fazın HP oranı, `avatarCount` pozitif tam sayı, `avatarHP` her Avatarın canıdır. `finish: "avatars"` son Avatarın ölüm klibi bittiğinde zafer verir. `finish: "boss"` aynı anda ana gövdenin hasar kilidini açar ve son vuruşu bekler.

Daelish denetleyicisi (`encounter.controller: "daelish"`) de `encounter.preset` kullanır; ayarlar `game/packs/daelish-arena.json` içindedir ve ön ayar zinciri özyinelemeli çözülür. Hikâye haritaları `encounter.boss` yazmaz, tip kimliği ön ayardan gelir. `actor` savaşan boss tipidir, `mode: "first"` savaşı faz II eşiğinde (`endBelow`) veya Sema yenildiğinde ödülsüz bitirir, `souls` kullanılabilen ruh yeteneklerini sınırlar.

## Canlı 3D karakterler (`rig3d`)

Paket bölümü `rig3d`, kimlik başına bir karakter; örnek `game/packs/rig3d.plague_doctor.json`. Varlık türü `rig3d: "<kimlik>"` ile bağlanır. `silent: true` olan NPC `dialogue` istemez.

| Alan | Anlamı |
| --- | --- |
| `model` | `assets/…glb` yolu; tek dosya en çok 25 MiB (build denetler). Dosya adı manifestte benzersizdir |
| `pixelsPerMeter`, `yaw`, `ground` | ölçek, derece cinsinden yön düzeltmesi, modelde zeminin yüksekliği (m) |
| `view` | `{width,height,below}` metre; zemin noktasının çevresinde çizilen alan. Taşan parça kırpılır |
| `camera` | ortografik `{azimuth,elevation}` derece; azimuth modelin +Z yönünden |
| `lights`, `emissive` | ortam ışığı, yönlü ışıklar; malzeme adına göre kendinden ışıma |
| `crossfade`, `rootNode` | klip geçişi (s); yatay konumu sabitlenen kök düğüm |
| `states` | `{idle, move}` klip adları; duruş ve hareket bunlardan seçilir |
| `anchors` | anchor adı → GLB düğüm adı |
| `clips` | GLB klip adı → `{duration, loop, next?, events}`; event `{id, kind:"marker", time, anchor?}`, `time ≤ duration` |

İsteğe bağlı `patrolSpeed` (px/s): F2 devriyesinin hızı (yoksa 35). Bir klipte aynı event adı tekrarlanırsa dönüştürücü `tug`, `tug.2` diye numaralar.

Klipler olay dosyasından üretilir: `node tools/convert-rig3d.js <animation_events.json> <kimlik> <assets/…glb>`. Yeniden çalıştırmak klipleri yeniler, elle ayarlanan alanları korur. Kabul: `tests/rig3d.test.js`.

Model her zaman sağa bakacak biçimde tanımlanır; sola dönüş 2D rigler gibi aynalamadır.

### Ayrılabilen parçalar

İsteğe bağlı alanlar; vermeyen rigler değişmeden çalışır.

| Alan | Anlamı |
| --- | --- |
| `parts` | gizlenebilen GLB düğüm adları (ör. `weapon_left`) |
| `clips.<ad>.hide` | o klip oynarken çizilmeyen parçalar |
| `actor.hidden3d` | kodun ayrıca gizlediği parçalar (çalışma anı; kayda yazılmaz) |
| `detach` | F2 önizlemesi: `{taraf: {node, rig, anchor}}`; `release_<taraf>` eventi parçayı ayrı rig olarak gösterir |
| `clips.<ad>.moveSpeed`, `travel` | bilgi: döngünün kaymasız yürüme hızı (m/s); tek seferlik klibin tasarlanan yer değiştirmesi (m). Motor kullanmaz |

Kabul: `tests/rig3d.test.js` (parça düğümleri skin'siz ayrı mesh; silahsız klipte gizli; release eventleri bir kez).

Sir Woof (`game/packs/rig3d.sir_woof.json`) olay dosyasından değil `python3 tools/sir-woof/export.py <kurt.glb> <kilic.glb>` ile üretilir (numpy, scipy, Pillow). Komut GLB'yi ve paketi yeniden yazar; elle değiştirilen kamera/görünüm ayarları korunur, klipler ve test sahnesi yenilenir.

## Ölü General savaşı (`controller: "dead_general"`)
Arena kaydı `game/packs/dead-general-arena.json` → `maps.<id>.encounter`. Hikâye haritası `preset` ile ödünç alır (`s03.arena`). `axeRigs` iki bağımsız balta rig'ini, `axes` uyarı/hız/aralık değerlerini, `moves` klip aşamalarını tanımlar.

- Aşama alanları: `hits` (klip marker'ı → hasar ve kutu), `contact` (zaman aralığında temas), `moves` (`stop`: oyuncuya yaklaş, `step`: sabit mesafe), `lift`, `rise`/`perch` (platforma sıçrama), `grab`, `throwAt`, `throw`, `when` (`caught`/`missed`), `guard`.
- Kabul: hasar faz eşiğini atlayamaz; 0 HP ölüm ya da ödül vermez; rage süresi yalnız simülasyon zamanıyla akar; yakalanan oyuncu her çıkışta serbest kalır; rage sırasında ölüm veya kayıt yüklemesi savaşı baştan başlatır; ödül bir kez verilir.
- Kayıt sürümü değişmedi. Eski kayıttaki `boss.radanan` yer tutucusu savaş başlarken silinir.
