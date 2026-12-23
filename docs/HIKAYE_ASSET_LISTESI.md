# Hikâye asset ihtiyaç listesi

`node tools/story_assets.js` ile hikâye paketlerinden üretilir; elle düzenleme. Buradaki kimlikler veride kullanılan kimliklerdir; dosya hazır olunca aynı kimlikle eklenir, akış değişmez. Eksik dosya oyunu durdurmaz.

## Portre ifade havuzu

Aşağıdaki bölümlerde yalnız veride geçen portreler listelenir. Önerilen tam havuz:

- Sema/Sera: normal, neşeli, öfkeli, alaycı, bıkkın, ciddi, şaşkın, üzgün
- Arnin: normal, neşeli, üzgün, meraklı, şaşkın, korkmuş, endişeli, öfkeli

## 00 — Yol Arkadaşı (`story.ch00`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s00.cave1` | Mağara ağzı | `ambient.s00.cave1` | — |
| `s00.cave2` | Mağara · İç geçit | `ambient.s00.cave2` | — |
| `s00.cave3` | Mağara · Derinlik | `ambient.s00.cave3` | — |
| `s00.road` | At arabası | `ambient.s00.road` | `prop.blanket_child` |
| `s00.village` | Köy meydanı | `ambient.s00.village` | — |
| `s00.inn` | Han | `ambient.s00.inn` | — |

- **Portreler:** `portrait.arnin.normal`, `portrait.arnin.surprised`, `portrait.muhtar.normal`, `portrait.sema.angry`, `portrait.sema.normal`, `portrait.sema.sad`, `portrait.sema.weary`
- **Müzik:** `music.boss.spriggan`, `music.ch00`, `music.dojo`
- **Boss / özel karşılaşma:** `boss.spriggan`
- **Harita varlıkları:** `ghost`, `ghoul.standard`, `npc.inn.prologue`, `npc.muhtar.ch00`, `npc.waiter.prologue`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.spriggan` | `cine.boss.spriggan.sema` | `sfx.cine.boss.spriggan.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.spriggan` | `cine.boss.spriggan.gaze` | `sfx.cine.boss.spriggan.gaze` | Spriggan Sema’ya bakar (karşı açı) |
| `cine.prologue.wreck` | `cine.prologue.wreck` | `sfx.cine.prologue.wreck` | Hasarlı araba |
| `cine.dojo` | `cine.dojo.01` | `sfx.cine.dojo.01` | Dağlar arasında dojo |
| `cine.dojo` | `cine.dojo.02` | `sfx.cine.dojo.02` | Çocuk Sema ahşap kılıçla eğitimde, usta arkasında |
| `cine.dojo` | `cine.dojo.03` | `sfx.cine.dojo.03` | Kapıda karanlık iblis silueti |
| `cine.dojo` | `cine.dojo.04` | `sfx.cine.dojo.04` | Yanan dojo, savaşan Kenshiler |
| `cine.dojo` | `cine.dojo.05` | `sfx.cine.dojo.05` | Usta iblisi mühürler; ışık ve uğultu |
| `cine.dojo` | `cine.dojo.06` | `sfx.cine.dojo.06` | Yasak Muramasa karanlık odada |
| `cine.dojo` | `cine.dojo.07` | `sfx.cine.dojo.07` | Çocuk Sema’nın eli kılıca uzanır |
| `cine.dojo` | `cine.dojo.08` | `sfx.cine.dojo.08` | Sema büyük kılıçla yanan dojodan kaçar |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.arnin.normal`, `portrait.sema.normal`

### Ses replikleri (73)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.s00.muhtar.idle` | Muhtar | Köylülere sorarım. Şimdilik burada kalabilir. |  |
| `vo.l012.c1` | Sema (seçenek) | Çocuğa yaklaş ve konuş |  |
| `vo.l012.c2` | Sema (seçenek) | Yoluna devam et |  |
| `vo.l015` | Çocuk | Bekle! Lütfen bekle! |  |
| `vo.l016` | Sema | ... |  |
| `vo.l017` | Çocuk | Beni burada bırakma! |  |
| `vo.l018` | Sema | Ah, lanet olsun... |  |
| `vo.l021` | Sema | Hey, çocuk. İyi misin? |  |
| `vo.l023` | Çocuk | ... |  |
| `vo.l025` | Sema | Burada ne yapıyorsun? |  |
| `vo.l027` | Çocuk | Arabamıza saldırdılar... Şurada... |  |
| `vo.l031` | Sema | Ailen nerede? |  |
| `vo.l033` | Çocuk | Benim ailem yok. |  |
| `vo.l035` | Sema | Peki arabadakiler kimdi? |  |
| `vo.l037` | Çocuk | Beni yanlarına almışlardı. Başka bir köye gidiyorduk. Uyandığımda kimse yoktu. |  |
| `vo.l039` | Sema | Ne zamandır buradasın? |  |
| `vo.l041` | Çocuk | Bilmiyorum... Geri gelirler diye bekliyordum. |  |
| `vo.l043` | Sema | Hadi, arabaya bin. Seni köye götüreceğim. |  |
| `vo.l045` | Çocuk | Ama ya geri gelirlerse? |  |
| `vo.l047` | Sema | Burada kalırsan ghoullara yem olacaksın. |  |
| `vo.l049` | Çocuk | Ghoul mu?! |  |
| `vo.l051` | Sema | Hadi, bin. |  |
| `vo.l055` | Arnin | Benim adım Arnin. Senin adın ne? |  |
| `vo.l057.sema` | Sema | Sema. |  |
| `vo.l057.sera` | Sera | Sera. |  |
| `vo.l059.sema` | Arnin | Sema onee-san, o kılıç senin mi? |  |
| `vo.l059.sera` | Arnin | Sera onee-san, o kılıç senin mi? |  |
| `vo.l061` | Sema | Evet. |  |
| `vo.l063` | Arnin | Çok ağır görünüyor. |  |
| `vo.l065` | Sema | Alışınca değil. |  |
| `vo.l067` | Arnin | Sen gerçekten bir hayalet avcısı mısın? |  |
| `vo.l069` | Sema | Evet. |  |
| `vo.l071` | Arnin | Kaç tane hayalet öldürdün? |  |
| `vo.l073` | Sema | Saymadım. |  |
| `vo.l075` | Arnin | Peki kaç yaşındasın? | ねえ、何歳なの？ |
| `vo.l077` | Sema | Yirmi yedi. | 27歳よ。 |
| `vo.l079` | Arnin | Gerçekten mi? | ほんとに？ |
| `vo.l081` | Sema | Ne demek gerçekten mi? | ほんとにって、どういう意味よ？ |
| `vo.l083` | Arnin | Hiç... | ううん、なんでもない…… |
| `vo.l087` | Arnin | Peki hayalet avcıları çok para kazanıyor mu? |  |
| `vo.l089` | Sema | Sen hiç susmuyor musun? |  |
| `vo.l091` | Arnin | Beni büyütenler de hep öyle söylerdi! |  |
| `vo.l093` | Sema | ... |  |
| `vo.l095` | Arnin | Peki senin ailene ne oldu, onee-san? |  |
| `vo.l097` | Sema | ... |  |
| `vo.l109.sema` | Arnin | Onee-san? Sema onee-san! |  |
| `vo.l109.sera` | Arnin | Onee-san? Sera onee-san! |  |
| `vo.l111` | Sema | Ha? |  |
| `vo.l113` | Arnin | Bir şey mi oldu? |  |
| `vo.l115` | Sema | Yok, bir şey yok. |  |
| `vo.l117` | Sema | Köye varmak üzereyiz. |  |
| `vo.l121` | Sema | Yol kenarında bu çocuğu buldum. Arabalarına saldırmışlar. |  |
| `vo.l123` | Muhtar | Ailesinden haber var mı? |  |
| `vo.l125` | Sema | Ailesi yokmuş. Belki köydekiler arabadaki insanları biliyordur. |  |
| `vo.l127` | Muhtar | Köylülere sorarım. Şimdilik burada kalabilir. |  |
| `vo.l129` | Sema | Güzel. Ben de yoluma devam edeyim. |  |
| `vo.l131` | Arnin | Ne?! |  |
| `vo.l133` | Sema | Ne oldu? |  |
| `vo.l135` | Arnin | Ben seninle gelmek istiyorum! |  |
| `vo.l137` | Sema | Ben gezmeye gitmiyorum, Arnin. |  |
| `vo.l139` | Arnin | Sana yardım edebilirim! |  |
| `vo.l141` | Sema | Nasıl? Hayaletlere soru sorarak mı? |  |
| `vo.l143` | Arnin | Yemek yapabilirim. Atlarla ilgilenebilirim. |  |
| `vo.l145` | Sema | Tehlikeli yerlere gidiyorum. |  |
| `vo.l147` | Arnin | Ama burada kimseyi tanımıyorum... |  |
| `vo.l149` | Sema | Beni de daha birkaç saat önce tanıdın. |  |
| `vo.l151` | Arnin | Lütfen, onee-san... |  |
| `vo.l151.c1` | Sema (seçenek) | Peki. Ama başıma iş açmayacaksın. |  |
| `vo.l151.c2` | Sema (seçenek) | Tamam lan, tamam! Kes artık ağlamayı. |  |
| `vo.l151.c3` | Sema (seçenek) | İyi. En azından atların bokunu temizleyecek biri olur. |  |
| `vo.l154.reply` | Arnin | Söz veriyorum! |  |
| `vo.l155.reply` | Arnin | Teşekkür ederim, onee-san! |  |
| `vo.l156.reply` | Arnin | Onu da yapabilirim! |  |

## 01 — Veba Köyü (`story.ch01`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s01.cart` | At arabası | `ambient.s01.cart` | — |
| `s01.village` | Veba Köyü | `ambient.s01.village` | — |
| `s01.inn` | Han | `ambient.s01.inn` | — |
| `s01.quarter` | Terk edilmiş mahalle | `ambient.s01.quarter` | — |
| `s01.graves` | Mezarlık | `ambient.s01.graves` | — |
| `s01.clinic` | Eski tedavi merkezi | `ambient.s01.clinic` | — |

- **Portreler:** `portrait.arnin.normal`, `portrait.hekim.normal`, `portrait.muhtar.normal`, `portrait.sema.normal`
- **Müzik:** `music.boss.plague_doctor`, `music.ch01`
- **Boss / özel karşılaşma:** `boss.plague_doctor`
- **Harita varlıkları:** `ghost`, `ghoul.standard`, `npc.inn.plague`, `npc.muhtar.ch01`, `npc.waiter.plague`, `skeleton`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.plague_doctor` | `cine.boss.plague_doctor.sema` | `sfx.cine.boss.plague_doctor.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.plague_doctor` | `cine.boss.plague_doctor.gaze` | `sfx.cine.boss.plague_doctor.gaze` | The Plague Doctor Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.hekim.normal`

### Ses replikleri (38)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l162` | Arnin | Nereye gidiyoruz, onee-san? |  |
| `vo.l164` | Sema | Yakınlarda bir köy var. Oraya. |  |
| `vo.l166` | Arnin | Orada da hayaletler mi var? |  |
| `vo.l168` | Sema | Umarım vardır. |  |
| `vo.l170` | Arnin | Neden? |  |
| `vo.l172` | Sema | Yoksa para kazanamayız. |  |
| `vo.l174` | Arnin | Bizim paramız mı? |  |
| `vo.l176` | Sema | Benim param. |  |
| `vo.l737` | Arnin | Köyün adı ne? |  |
| `vo.l739` | Sema | Bilmiyorum. |  |
| `vo.l741` | Arnin | Haritada yazmıyor mu? |  |
| `vo.l743` | Sema | Haritam yok. |  |
| `vo.l745` | Arnin | Peki nereye gittiğimizi nereden biliyorsun? |  |
| `vo.l747` | Sema | Yolun sonundan. |  |
| `vo.l182` | Muhtar | Siz hayalet avcısı olmalısınız. |  |
| `vo.l184` | Sema | Burada ne olmuş? |  |
| `vo.l186` | Muhtar | Birkaç ay önce köyümüzde salgın başladı. Hekimimiz de hastalığa yakalandı. Onu gömdüğümüz geceden beri insanlar kayboluyor. |  |
| `vo.l188` | Sema | Ölmeden önce de kötü bir hekim miydi? |  |
| `vo.l190` | Muhtar | Hayır, aksine çok iyi bir adamdı. Ama artık eski tedavi merkezinden çığlıklar duyuyoruz. |  |
| `vo.l192` | Sema | Ödül ne kadar? |  |
| `vo.l194` | Muhtar | İki yüz altın verebiliriz. |  |
| `vo.l194.c1` | Sema (seçenek) | Anlaştık. |  |
| `vo.l194.c2` | Sema (seçenek) | Bu kadar boktan bir yer için az değil mi? |  |
| `vo.l194.c3` | Sema (seçenek) | Umarım altınlara da hastalık bulaşmamıştır. |  |
| `vo.l196.reply` | Muhtar | Tanrı yardımcınız olsun. |  |
| `vo.l197.reply` | Muhtar | Elimizden gelen bu, hanımefendi. |  |
| `vo.l198.reply` | Muhtar | Merak etmeyin, altınlar temiz. |  |
| `vo.l204` | Hekim | Yeni bir hasta... |  |
| `vo.l206` | Sema | Hasta değilim. |  |
| `vo.l208` | Hekim | Hepsi öyle söyler. |  |
| `vo.l208.c1` | Sema (seçenek) | Tedaviyi bitirme vaktin geldi. |  |
| `vo.l208.c2` | Sema (seçenek) | Bana dokunursan o elini götüne sokarım. |  |
| `vo.l208.c3` | Sema (seçenek) | Randevu almam gerekiyor mu? |  |
| `vo.l218` | Arnin | Onee-san! Doktoru öldürdün mü? |  |
| `vo.l220` | Sema | Evet. |  |
| `vo.l222` | Arnin | Ama zaten ölüydü. |  |
| `vo.l224` | Sema | Arnin... |  |
| `vo.l226` | Arnin | Tamam, sustum. |  |

## 02 — Cadıların Bataklığı (`story.ch02`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s02.cart` | At arabası | `ambient.s02.cart` | `prop.blanket_trap` |
| `s02.village` | Bataklık köyü | `ambient.s02.village` | — |
| `s02.inn` | Han | `ambient.s02.inn` | — |
| `s02.marsh` | Bataklık · Ahşap geçitler | `ambient.s02.marsh` | — |
| `s02.forest` | Ölü orman | `ambient.s02.forest` | — |
| `s02.temple` | Cadı tapınağı | `ambient.s02.temple` | — |

- **Portreler:** `portrait.arnin.normal`, `portrait.sema.normal`, `portrait.witch_middle.normal`, `portrait.witch_old.normal`, `portrait.witch_young.normal`, `portrait.woman.normal`
- **Müzik:** `music.boss.witches`, `music.ch02`
- **Boss / özel karşılaşma:** `boss.witch_middle`, `boss.witch_old`, `boss.witch_young`
- **Harita varlıkları:** `elite.spriggan`, `ghost`, `ghoul.acid`, `ghoul.standard`, `npc.inn.swamp`, `npc.waiter.swamp`, `npc.woman.ch02`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.ch02.trap` | `cine.ch02.trap` | `sfx.cine.ch02.trap` | Battaniyeden ghoul çıkar |
| `cine.boss.witches` | `cine.boss.witches.sema` | `sfx.cine.boss.witches.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.witches` | `cine.boss.witches.gaze` | `sfx.cine.boss.witches.gaze` | Üç Cadı Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.arnin.normal`, `portrait.witch_young.normal`

### Ses replikleri (57)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l231.sema` | Arnin | Sema onee-san, kaç yaşındasın? Köydeki adam senin otuz yaşında olduğunu söyledi. | セマお姉さん、何歳なの？ 村のおじさんが30歳だって言ってたよ。 |
| `vo.l231.sera` | Arnin | Sera onee-san, kaç yaşındasın? Köydeki adam senin otuz yaşında olduğunu söyledi. | セラお姉さん、何歳なの？ 村のおじさんが30歳だって言ってたよ。 |
| `vo.l231.c1` | Sema (seçenek) | Yirmi yedi. Köydeki adam yanlış biliyor. | 27歳よ。村の人が間違ってるだけ。 |
| `vo.l231.c2` | Sema (seçenek) | Siktir git Arnin, yaşımı sorgulama. | うるせえ、アルニン。年のことは聞くな。 |
| `vo.l231.c3` | Sema (seçenek) | Yirmi yedi. Son üç yıldır yirmi yediyim. | 27歳よ。ここ3年ずっと27歳。 |
| `vo.l233.reply` | Arnin | Onee-san, yalancısın! | お姉さんの嘘つき！ |
| `vo.l234.reply` | Arnin | Onee-san, çok korkunçsun! | お姉さん、怖いよ！ |
| `vo.l235.reply` | Arnin | Onee-san, yalancısın! | お姉さんの嘘つき！ |
| `vo.l237.c1` | Sema (seçenek) | Hey çocuk, sen iyi misin? |  |
| `vo.l237.c2` | Sema (seçenek) | Arabada başka yer yok. Devam edelim. |  |
| `vo.l237.c3` | Sema (seçenek) | Yetimhaneye döndü amına koyayım. |  |
| `vo.l238.arnin` | Arnin | Onee-san! |  |
| `vo.l238.sema` | Sema | Bir daha yol kenarından kimseyi almıyorum! |  |
| `vo.l239.arnin` | Arnin | Ama belki yardıma ihtiyacı vardır... |  |
| `vo.l239.sema` | Sema | Köye vardığımızda haber veririz. |  |
| `vo.l240.arnin` | Arnin | Yetimhane ne demek? |  |
| `vo.l240.sema` | Sema | Boş ver. |  |
| `vo.l749` | Arnin | Burada çok fazla sivrisinek var. |  |
| `vo.l751` | Sema | Bataklığa yaklaşıyoruz. |  |
| `vo.l753` | Arnin | Orada ne var? |  |
| `vo.l755` | Sema | Su, çamur, sivrisinek. |  |
| `vo.l757` | Arnin | Başka? |  |
| `vo.l759` | Sema | Umarım bir iş. |  |
| `vo.l246` | Kadın | Kardeşim üç gün önce bataklığa gitti. Hâlâ dönmedi. |  |
| `vo.l248` | Sema | Bataklıkta ne işi vardı? |  |
| `vo.l250` | Kadın | Annemizin sesini duyduğunu söyledi. |  |
| `vo.l252` | Sema | Anneniz nerede? |  |
| `vo.l254` | Kadın | Beş yıl önce öldü. |  |
| `vo.l260` | Genç | Ne kadar güzel bir beden... |  |
| `vo.l262` | Orta yaşlı | Saçlarını ben istiyorum. |  |
| `vo.l264` | Yaşlı | Gözleri benim olsun. |  |
| `vo.l264.c1` | Sema (seçenek) | Üçünüzü de geldiğiniz yere göndereceğim. |  |
| `vo.l264.c2` | Sema (seçenek) | Sıraya girin, orospular. |  |
| `vo.l264.c3` | Sema (seçenek) | Önce bir fiyat konusunda anlaşalım. |  |
| `vo.l270` | Yaşlı | Dilini de ben alacağım. |  |
| `vo.l274` | Arnin | Onee-san, kılıç kullanmayı kimden öğrendin? |  |
| `vo.l276` | Sema | Ustamdan. |  |
| `vo.l278` | Arnin | O da hayalet avcısı mıydı? |  |
| `vo.l280` | Sema | Hayır. Bir Kenshi'ydi. |  |
| `vo.l282` | Arnin | Şimdi nerede? |  |
| `vo.l284` | Sema | Öldü. Uzun zaman önce. |  |
| `vo.l286` | Arnin | Özür dilerim. |  |
| `vo.l288` | Sema | Önemli değil. |  |
| `vo.l290` | Arnin | Ne oldu ona? |  |
| `vo.l292` | Sema | Senin yaşlarındayken bir dojoda yaşıyordum. Benim de ailem yoktu. Oradakiler büyüttü beni. |  |
| `vo.l294` | Arnin | Benim gibi mi? |  |
| `vo.l296` | Sema | Evet. Senin gibi. Bir gün bir iblis dojomuza saldırdı. Ustam dahil neredeyse herkesi öldürdü. |  |
| `vo.l298` | Arnin | Sen nasıl kurtuldun? |  |
| `vo.l300` | Sema | Ustam onu durdurdu. Ben de kaçtım. |  |
| `vo.l302` | Arnin | Peki iblise ne oldu? |  |
| `vo.l304` | Sema | Bilmiyorum. Umarım gebermiştir. |  |
| `vo.l308` | Arnin | Artık yalnız değilsin ama. |  |
| `vo.l310` | Sema | ... |  |
| `vo.l312` | Arnin | Ben varım! |  |
| `vo.l312.c1` | Sema (seçenek) | Evet, varsın. |  |
| `vo.l312.c2` | Sema (seçenek) | Başımın belası olarak. |  |
| `vo.l312.c3` | Sema (seçenek) | Ne yazık ki. |  |

## 03 — Ölü General (`story.ch03`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s03.cart` | At arabası | `ambient.s03.cart` | — |
| `s03.city` | Başkent | `ambient.s03.city` | — |
| `s03.inn` | Han | `ambient.s03.inn` | — |
| `s03.palace` | Saray | `ambient.s03.palace` | — |
| `s03.field` | Eski savaş alanı | `ambient.s03.field` | — |
| `s03.walls` | Yıkılmış surlar | `ambient.s03.walls` | — |
| `s03.arena` | Generalin meydanı | `ambient.s03.arena` | — |
| `s03.chamber` | Saray odası | `ambient.s03.chamber` | — |

- **Portreler:** `portrait.arnin.normal`, `portrait.queen.normal`, `portrait.radanan.normal`, `portrait.sema.normal`
- **Müzik:** `music.boss.radanan`, `music.ch03`
- **Boss / özel karşılaşma:** `boss.radanan`
- **Harita varlıkları:** `ghost`, `npc.inn.capital`, `npc.queen`, `npc.waiter.capital`, `skeleton`, `skeleton.crossbow`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.radanan` | `cine.boss.radanan.sema` | `sfx.cine.boss.radanan.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.radanan` | `cine.boss.radanan.gaze` | `sfx.cine.boss.radanan.gaze` | Radanan Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.radanan.normal`

### Ses replikleri (44)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l321.sema` | Arnin | Sema onee-san, KOTOR ne demek? |  |
| `vo.l321.sera` | Arnin | Sera onee-san, KOTOR ne demek? |  |
| `vo.l321.c1` | Sema (seçenek) | Bilmiyorum. |  |
| `vo.l321.c2` | Sema (seçenek) | Bu çağın sorusu değil. |  |
| `vo.l321.c3` | Sema (seçenek) | İki dakika sus, Arnin. |  |
| `vo.l321.c4` | Sema (seçenek) | Pantolon markası. Yanlış yazmışlar, doğrusu Koton. |  |
| `vo.l323.reply` | Arnin | Hımm... |  |
| `vo.l324.reply` | Arnin | Hangi çağın sorusu peki? |  |
| `vo.l325.reply` | Arnin | Peki, onee-san... |  |
| `vo.l326.reply` | Arnin | Haa, anladım! |  |
| `vo.l330` | Arnin | Vay be! Burada daha önce bulundun mu? |  |
| `vo.l332` | Sema | Hayır. |  |
| `vo.l334` | Arnin | Sence burada bir kral var mıdır? |  |
| `vo.l336` | Sema | Kraliçe var. |  |
| `vo.l338` | Arnin | Onu görebilir miyiz? |  |
| `vo.l340` | Sema | Sanmıyorum. |  |
| `vo.l761` | Arnin | Buradaki evler çok büyük! |  |
| `vo.l763` | Sema | Başkente yaklaşıyoruz. |  |
| `vo.l765` | Arnin | Burada zengin olabilir miyiz? |  |
| `vo.l767` | Sema | Ben olabilirim. |  |
| `vo.l769` | Arnin | Peki ya ben? |  |
| `vo.l771` | Sema | Sen de zengin birini tanıyor olursun. |  |
| `vo.l344` | Kraliçe | Demek meşhur kızıl saçlı Kenshi sensin. |  |
| `vo.l344.c1` | Sema (seçenek) | Majesteleri. |  |
| `vo.l344.c2` | Sema (seçenek) | Beni neden çağırdınız? |  |
| `vo.l344.c3` | Sema (seçenek) | Şöhretim benden hızlı yolculuk ediyor. |  |
| `vo.l350` | Kraliçe | Yardımına ihtiyacım var. Krallığımın en güçlü generalini öldürmeni istiyorum. |  |
| `vo.l352` | Sema | Bir suikastçı değilim. |  |
| `vo.l354` | Kraliçe | Kendisi zaten ölü. |  |
| `vo.l356` | Sema | O zaman doğru kişiyi çağırmışsınız. |  |
| `vo.l360` | Radanan | Hangi ordunun savaşçısısın? |  |
| `vo.l362` | Sema | Hiçbirinin. |  |
| `vo.l364` | Radanan | O hâlde burada ne arıyorsun? |  |
| `vo.l366` | Sema | Seni öldürmem için para verdiler. |  |
| `vo.l368` | Radanan | Bir generalin karşısına tek başına mı çıktın? |  |
| `vo.l368.c1` | Sema (seçenek) | Bir kişi yeterli. |  |
| `vo.l368.c2` | Sema (seçenek) | Alt tarafı bir ölüsün. |  |
| `vo.l368.c3` | Sema (seçenek) | İstersen gidip bir ordu getireyim, bekler misin? |  |
| `vo.l376` | Arnin | Onee-san, hayatımda hiç bu kadar büyük bir yatak görmedim! |  |
| `vo.l378` | Sema | Tadını çıkar. Yarın yine arabadasın. |  |
| `vo.l380` | Arnin | Burada yaşamamız mümkün değil mi? |  |
| `vo.l382` | Sema | Kraliçeye sor. |  |
| `vo.l384` | Arnin | Gerçekten mi? |  |
| `vo.l386` | Sema | Hayır, Arnin. |  |

## 04 — Son Ağıt (`story.ch04`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s04.cart` | At arabası | `ambient.s04.cart` | — |
| `s04.town` | Katedral kasabası | `ambient.s04.town` | — |
| `s04.inn` | Han | `ambient.s04.inn` | — |
| `s04.graves` | Katedral mezarlığı | `ambient.s04.graves` | — |
| `s04.crypt` | Yeraltı mezarları | `ambient.s04.crypt` | — |
| `s04.nave` | Ana ibadet salonu | `ambient.s04.nave` | — |

- **Portreler:** `portrait.arnin.normal`, `portrait.priest.normal`, `portrait.sema.normal`
- **Müzik:** `music.boss.lacrimosa`, `music.ch04`
- **Boss / özel karşılaşma:** `boss.lacrimosa`
- **Harita varlıkları:** `ghost`, `npc.inn.cathedral`, `npc.priest`, `npc.waiter.cathedral`, `skeleton`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.lacrimosa` | `cine.boss.lacrimosa.sema` | `sfx.cine.boss.lacrimosa.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.lacrimosa` | `cine.boss.lacrimosa.gaze` | `sfx.cine.boss.lacrimosa.gaze` | Lacrimosa Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.sema.normal`

### Ses replikleri (41)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l389` | Arnin | Onee-san, ne zamana kadar hayalet avlayacaksın? |  |
| `vo.l391` | Sema | Bilmiyorum. |  |
| `vo.l393` | Arnin | Yaşlanınca da mı? |  |
| `vo.l395` | Sema | Yaş konusunu kapatmıştık. |  |
| `vo.l397` | Arnin | Ama bir gün emekli olacaksın, değil mi? |  |
| `vo.l399` | Sema | Belki. |  |
| `vo.l401` | Arnin | Sonra ne yapacaksın? |  |
| `vo.l401.c1` | Sema (seçenek) | Küçük bir ev alırım. |  |
| `vo.l401.c2` | Sema (seçenek) | Her şeyden uzakta, kafamı dinlerim. |  |
| `vo.l401.c3` | Sema (seçenek) | Yirmi yedi yaşında emekli olmak için biraz erken. |  |
| `vo.l407` | Arnin | Ben de seninle kalabilir miyim? |  |
| `vo.l409` | Sema | O zamana kadar büyümüş olursun. |  |
| `vo.l411` | Arnin | Olsun. |  |
| `vo.l773` | Arnin | Şu büyük bina ne? |  |
| `vo.l775` | Sema | Katedral. |  |
| `vo.l777` | Arnin | İçinde rahipler mi yaşıyor? |  |
| `vo.l779` | Sema | Genellikle. |  |
| `vo.l781` | Arnin | Hayaletler de olabilir mi? |  |
| `vo.l783` | Sema | Umarım. |  |
| `vo.l415` | Rahip | Her gece ağlıyor. |  |
| `vo.l417` | Sema | Kim? |  |
| `vo.l419` | Rahip | Katedraldeki kadın. İçeri girenlerin hiçbiri geri dönmedi. |  |
| `vo.l421` | Arnin | Neden ağlıyormuş? |  |
| `vo.l423` | Rahip | Bilmiyoruz, evlat. |  |
| `vo.l425` | Sema | İçeride başka hayaletler var mı? |  |
| `vo.l427` | Rahip | Çok sayıda. |  |
| `vo.l429` | Sema | Ödülü konuşalım. |  |
| `vo.l435` | Sema | ... |  |
| `vo.l437` | Sema | Neyin yasını tutuyorsun acaba? |  |
| `vo.l441` | Arnin | Onee-san, çok yoruldun mu? |  |
| `vo.l443` | Sema | Biraz. |  |
| `vo.l445` | Arnin | Yarın nereye gidiyoruz? |  |
| `vo.l447` | Sema | Henüz bilmiyorum. |  |
| `vo.l449` | Arnin | Ben bir yer biliyorum. |  |
| `vo.l451` | Sema | Neresi? |  |
| `vo.l453` | Arnin | Buradan çok uzakta olmayan eski bir kale varmış. Köydekiler orada çok güçlü bir iblisin yaşadığını söylüyor. |  |
| `vo.l455` | Sema | Köydekiler mi söyledi? |  |
| `vo.l457` | Arnin | Evet. |  |
| `vo.l459` | Sema | Sabah bakarız. |  |
| `vo.l461` | Arnin | İyi geceler, onee-san. |  |
| `vo.l463` | Sema | İyi geceler, Arnin. |  |

## 05 — Oburluk (`story.ch05`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s05.cart` | At arabası | `ambient.s05.cart` | — |
| `s05.gate` | Kale girişi | `ambient.s05.gate` | — |
| `s05.halls` | Kale koridorları | `ambient.s05.halls` | — |
| `s05.throne` | Taht salonu | `ambient.s05.throne` | `prop.throne` |

- **Portreler:** `portrait.arnin.normal`, `portrait.arnin.serious`, `portrait.daelish.normal`, `portrait.sema.normal`
- **Müzik:** `music.betrayal`, `music.boss.daelish_first`, `music.ch05`, `music.throne`
- **Boss / özel karşılaşma:** `boss.daelish_first`
- **Harita varlıkları:** `elite.spriggan`, `ghost`, `skeleton`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.turn.01` | `cine.turn.01` | `sfx.cine.turn.01` | Boş taht önünde Sema |
| `cine.turn.02` | `cine.turn.02` | `sfx.cine.turn.02` | Arkasında Arnin |
| `cine.turn.03` | `cine.turn.03` | `sfx.cine.turn.03` | Arnin kolyeyi çıkarır |
| `cine.turn.full` | `cine.turn.04` | `sfx.cine.turn.04` | Yükselen ruhlar |
| `cine.turn.full` | `cine.turn.05` | `sfx.cine.turn.05` | Karanlık içinde beden değişimi |
| `cine.turn.full` | `cine.turn.06` | `sfx.cine.turn.06` | Daelish gerçek formu |
| `cine.turn.full` | `cine.turn.07` | `sfx.cine.turn.07` | Eksik serçe parmak, yakın çekim |
| `cine.turn.full` | `cine.turn.08` | `sfx.cine.turn.08` | Sema ve Daelish karşı karşıya |
| `cine.turn.full` | `cine.turn.memory` | `sfx.cine.turn.memory` | Dojo anısı: ustanın darbesi iblisin eline iner |
| `cine.ch05.fall` | `cine.ch05.fall` | `sfx.cine.ch05.fall` | Daelish Sema’yı yere düşürür |
| `cine.ch05.death` | `cine.ch05.death` | `sfx.cine.ch05.death` | Son darbe; kılıç yere düşer |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.arnin.normal`, `portrait.arnin.serious`, `portrait.daelish.normal`, `portrait.sema.normal`

### Ses replikleri (41)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l468` | Arnin | Onee-san, daha önce hiç iblis öldürdün mü? |  |
| `vo.l470` | Sema | Birkaç tane. |  |
| `vo.l472` | Arnin | Hayaletlerden daha mı güçlüler? |  |
| `vo.l474` | Sema | Bazıları çok daha güçlü. |  |
| `vo.l476` | Arnin | Ya öldüremeyeceğin kadar güçlüyse? |  |
| `vo.l478` | Sema | O zaman kaçarım. |  |
| `vo.l480` | Arnin | Sen de kaçar mısın? |  |
| `vo.l480.c1` | Sema (seçenek) | Hayatta kalmak da savaşmanın bir parçası. |  |
| `vo.l480.c2` | Sema (seçenek) | Ölmekten iyidir, salak. |  |
| `vo.l480.c3` | Sema (seçenek) | Yirmi yedi yaşında ölmek istemiyorum. |  |
| `vo.l486` | Arnin | Anladım! |  |
| `vo.l785` | Arnin | Kaleye çok az kaldı, onee-san. |  |
| `vo.l787` | Sema | Daha önce burada bulundun mu? |  |
| `vo.l789` | Arnin | Hayır. Köydekiler tarif etmişti. |  |
| `vo.l791` | Sema | Güzel. Bu iş de bitince birkaç gün dinleniriz. |  |
| `vo.l793` | Arnin | Söz mü? |  |
| `vo.l795` | Sema | Söz. |  |
| `vo.l490` | Arnin | İşte orası! |  |
| `vo.l492` | Sema | Sen arabada kal. Uzun sürmez. |  |
| `vo.l494` | Arnin | Tamam, onee-san. |  |
| `vo.l500` | Sema | ... Kaçtın mı? |  |
| `vo.l502.sema` | Arnin | Çok gürültü yapıyorsun, Sema. |  |
| `vo.l502.sera` | Arnin | Çok gürültü yapıyorsun, Sera. |  |
| `vo.l506` | Arnin | Kimsenin kaçtığı yok. |  |
| `vo.l508` | Sema | Arnin? Sana arabada kalmanı söylemiştim. |  |
| `vo.l512` | Sema | Arnin? |  |
| `vo.l516` | Arnin | Gerçekten çok yardımcı oldun, onee-san. |  |
| `vo.l518` | Sema | Ne yapıyorsun? |  |
| `vo.l520` | Arnin | Bunca yıldır o lanet mührün beni öldürmesini bekliyordum. Sonra karşıma sen çıktın. |  |
| `vo.l524` | Arnin | Biraz ironik, değil mi? |  |
| `vo.l528` | Sema | Sendin... |  |
| `vo.l530` | Daelish | Beni hatırlamana sevindim. |  |
| `vo.l532` | Sema | O çocuk... |  |
| `vo.l534` | Daelish | Hiç var olmadı. |  |
| `vo.l536` | Sema | ... |  |
| `vo.l538` | Daelish | Ama itiraf etmeliyim. Seninle yolculuk etmek oldukça eğlenceliydi. |  |
| `vo.l540` | Sema | Seni öldüreceğim. |  |
| `vo.l542` | Daelish | Ustan da denemişti. |  |
| `vo.l546` | Daelish | Gerçekten ustana benziyorsun. |  |
| `vo.l548` | Sema | Siktir git... |  |
| `vo.l550` | Daelish | Elveda, onee-san. |  |

## 06 — Ölümün Ötesinde (`story.ch06`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s06.wake` | Ruhlar diyarı | `ambient.s06.wake` | — |
| `s06.forgotten` | Unutulmuş Ruhlar | `ambient.s06.forgotten` | — |
| `s06.passage` | Ölülerin Geçidi | `ambient.s06.passage` | — |
| `s06.gate` | Son Kapı | `ambient.s06.gate` | `prop.last_gate` |

- **Portreler:** `portrait.sema.normal`, `portrait.snough.normal`, `portrait.usta.normal`
- **Müzik:** `music.boss.snough`, `music.ch06`
- **Boss / özel karşılaşma:** `boss.snough`
- **Harita varlıkları:** `ghost`, `npc.usta`, `skeleton`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.snough` | `cine.boss.snough.sema` | `sfx.cine.boss.snough.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.snough` | `cine.boss.snough.gaze` | `sfx.cine.boss.snough.gaze` | Cellat Snough Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.usta.normal`

### Ses replikleri (40)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l557` | Sema | Neresi burası? |  |
| `vo.l559` | Usta | Ayağa kalk. |  |
| `vo.l561` | Sema | Usta...? |  |
| `vo.l563` | Usta | Seni burada görmeyi beklemiyordum. |  |
| `vo.l565` | Sema | Öldüm mü? |  |
| `vo.l567` | Usta | Evet. |  |
| `vo.l567.c1` | Sema (seçenek) | Demek gerçekten öldüm. |  |
| `vo.l567.c2` | Sema (seçenek) | Hassiktir. |  |
| `vo.l567.c3` | Sema (seçenek) | En azından artık yaşlanmayacağım. |  |
| `vo.l573` | Usta | Ölüm bile seni değiştirmemiş. |  |
| `vo.l575` | Sema | O iblis hâlâ hayatta. Bizi öldüren iblis. |  |
| `vo.l577` | Usta | Biliyorum. |  |
| `vo.l579` | Sema | Onu öldüremedim. |  |
| `vo.l581` | Usta | Henüz değil. |  |
| `vo.l583` | Sema | Ne demek henüz değil? |  |
| `vo.l585` | Usta | Ruhların dünyasına girmiş olman, burada kalmak zorunda olduğun anlamına gelmez. |  |
| `vo.l587` | Sema | Geri dönebilir miyim? |  |
| `vo.l589` | Usta | Bedenine değil. Ama dünyaya, evet. |  |
| `vo.l591` | Sema | Nasıl? |  |
| `vo.l593` | Usta | Bu diyarın bir çıkışı var. Sana yolu göstereceğim. |  |
| `vo.l597` | Usta | Çıkış burada. |  |
| `vo.l599` | Sema | Şu koca şey de bekçisi sanırım. |  |
| `vo.l601` | Usta | Cellat Snough. Buradan kimsenin geçmesine izin vermez. |  |
| `vo.l603` | Sema | Tabii ki. |  |
| `vo.l607` | Usta | Bundan sonrasını kendin yapmalısın. |  |
| `vo.l609` | Snough | Ölüler geri dönemez. |  |
| `vo.l609.c1` | Sema (seçenek) | Henüz bitirmediğim bir iş var. |  |
| `vo.l609.c2` | Sema (seçenek) | Çekil önümden, şişko. |  |
| `vo.l609.c3` | Sema (seçenek) | İade politikanız biraz katıymış. |  |
| `vo.l615` | Snough | Burada kalacaksın. |  |
| `vo.l619` | Sema | Sen de benimle gelebilirsin. |  |
| `vo.l621` | Usta | Benim dünyadaki işim çoktan bitti. |  |
| `vo.l623` | Sema | ... |  |
| `vo.l625` | Usta | O kılıcı dojodan aldığın günü hatırlıyor musun? |  |
| `vo.l627` | Sema | Evet. |  |
| `vo.l629` | Usta | Yasak olduğunu biliyordun. |  |
| `vo.l631` | Sema | Bunun için özür dilerim. |  |
| `vo.l633` | Usta | İyi ki almışsın. |  |
| `vo.l637` | Usta | Şimdi git. Başladığımız işi bitir. |  |
| `vo.l639` | Sema | Teşekkür ederim, usta. |  |

## 07 — Sadakat (`story.ch07`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s07.forest` | Ölü Orman | `ambient.s07.forest` | — |
| `s07.cemetery` | Eski Mezarlık | `ambient.s07.cemetery` | — |
| `s07.pass` | Kale Geçidi | `ambient.s07.pass` | — |

- **Portreler:** `portrait.sema.normal`
- **Müzik:** `music.boss.sir_woof`, `music.ch07`
- **Boss / özel karşılaşma:** `boss.sir_woof`
- **Harita varlıkları:** `elite.spriggan`, `ghost`, `skeleton`, `skeleton.crossbow`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.sir_woof` | `cine.boss.sir_woof.sema` | `sfx.cine.boss.sir_woof.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.sir_woof` | `cine.boss.sir_woof.gaze` | `sfx.cine.boss.sir_woof.gaze` | Sir Woof Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.sema.normal`

### Ses replikleri (5)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l647` | Sema | Güzel köpek... |  |
| `vo.l649.c1` | Sema (seçenek) | Yolumdan çekil. |  |
| `vo.l649.c2` | Sema (seçenek) | Bırak o kılıcı, lan. |  |
| `vo.l649.c3` | Sema (seçenek) | Otur. Pati ver. |  |
| `vo.l657` | Sema | Denemeye değerdi. |  |

## 08 — Yenilgiyi Bilmeyen (`story.ch08`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s08.inner` | İç Kale | `ambient.s08.inner` | — |
| `s08.corridor` | Saray Koridorları | `ambient.s08.corridor` | — |
| `s08.garden` | Solgun Bahçe | `ambient.s08.garden` | — |

- **Portreler:** `portrait.nalenia.normal`, `portrait.sema.normal`
- **Müzik:** `music.boss.nalenia`, `music.ch08`
- **Boss / özel karşılaşma:** `boss.nalenia`
- **Harita varlıkları:** `ghost`, `ghoul.red`, `skeleton`

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.boss.nalenia` | `cine.boss.nalenia.sema` | `sfx.cine.boss.nalenia.sema` | Sema içeri girer, yukarı bakar (alttan çekim) |
| `cine.boss.nalenia` | `cine.boss.nalenia.gaze` | `sfx.cine.boss.nalenia.gaze` | Nalenia Sema’ya bakar (karşı açı) |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.nalenia.normal`, `portrait.sema.normal`

### Ses replikleri (11)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l663` | Nalenia | Buraya kadar gelmeyi başarmışsın. |  |
| `vo.l665` | Sema | Daelish nerede? |  |
| `vo.l667` | Nalenia | Önce beni geçmen gerekiyor. |  |
| `vo.l671` | Nalenia | Ben Nalenia, Daelish'in kılıcı. Ve ben hiçbir zaman yenilgi nedir bilmedim. |  |
| `vo.l671.c1` | Sema (seçenek) | O zaman bugün öğreneceksin. |  |
| `vo.l671.c2` | Sema (seçenek) | Sikimde değil, çek kılıcını. |  |
| `vo.l671.c3` | Sema (seçenek) | Bunu daha önce bir yerden duymuştum. |  |
| `vo.l673.reply` | Nalenia | Görelim bakalım. |  |
| `vo.l674.reply` | Nalenia | Sabırsızsın. |  |
| `vo.l675.reply` | Nalenia | O hâlde neyle karşılaşacağını biliyorsun. |  |
| `vo.l679` | Sema | Artık biliyorsun. |  |

## 09 — Melmont’un Laneti (`story.ch09`)

### Haritalar

| Kimlik | Ad | Ortam sesi | Nesne görselleri |
|---|---|---|---|
| `s09.throne` | Taht salonu | `ambient.s09.throne` | `prop.throne` |

- **Portreler:** `portrait.arnin.normal`, `portrait.daelish.normal`, `portrait.sema.normal`
- **Müzik:** `music.boss.daelish_final`, `music.ch09`, `music.finale`
- **Boss / özel karşılaşma:** `boss.daelish_final`, `npc.arnin`
- **Harita varlıkları:** —

### Sinematikler

| Sinematik | Görsel | Ses | Sahne notu |
|---|---|---|---|
| `cine.ch09.revert` | `cine.ch09.revert` | `sfx.cine.ch09.revert` | Daelish Arnin formuna döner, yerde oturur ve ağlar |
| `cine.ending.blow` | `cine.ending.blow` | `sfx.cine.ending.blow` | Son darbe |
| `cine.ending.good` | `cine.ending.good.release` | `sfx.cine.ending.good.release` | Daelish yok olur, ruhlar serbest kalır |
| `cine.ending.good` | `cine.ending.good.sheathe` | `sfx.cine.ending.good.sheathe` | Boş taht önünde Muramasa kınına girer |
| `cine.ending.good` | `cine.ending.good.road` | `sfx.cine.ending.good.road` | Gün doğarken boş orman yolu |
| `cine.ending.bad` | `cine.ending.bad.consume` | `sfx.cine.ending.bad.consume` | Masum ifade kaybolur; Daelish Sema’yı öldürür |
| `cine.ending.bad` | `cine.ending.bad.throne` | `sfx.cine.ending.bad.throne` | Daelish tahtında kolyeyi takar |
| `cine.ending.bad` | `cine.ending.bad.road` | `sfx.cine.ending.bad.road` | Yol kenarında battaniyeye sarılmış çocuk; yaklaşan araba sesi |

Sinematik içeren sahnelerde kullanılan portreler: `portrait.arnin.normal`

### Ses replikleri (21)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.l686` | Daelish | ... Onee-san? |  |
| `vo.l690` | Daelish | Seni öldürdüğüme oldukça emindim. |  |
| `vo.l692` | Sema | Öldürdün. |  |
| `vo.l694` | Daelish | Ölülerin geri dönmesi ne kadar rahatsız edici. |  |
| `vo.l696` | Sema | Bir hayalet avcısına mı söylüyorsun bunu? |  |
| `vo.l700` | Daelish | Bütün bunları intikam için mi yaptın? |  |
| `vo.l700.c1` | Sema (seçenek) | Ustam için. Dojom için. |  |
| `vo.l700.c2` | Sema (seçenek) | Seni gebertmek için. |  |
| `vo.l700.c3` | Sema (seçenek) | Yolculuğumuzu tamamlamak için. |  |
| `vo.l706` | Daelish | Öyleyse tamamlayalım. |  |
| `vo.l712` | Arnin | Onee-san... |  |
| `vo.l714` | Sema | ... |  |
| `vo.l716` | Arnin | Lütfen... Özür dilerim. |  |
| `vo.l720` | Arnin | Canım çok acıyor... Eve gidelim mi, onee-san? |  |
| `vo.l724` | Arnin | Lütfen, onee-san... |  |
| `vo.l724.c1` | Sema (seçenek) | Sen Arnin değilsin. |  |
| `vo.l724.c2` | Sema (seçenek) | Bu numarayı bir daha yemeyeceğim. |  |
| `vo.l724.c3` | Sema (seçenek) | Arnin... |  |
| `vo.l727.sema` | Sema | Arnin hiçbir zaman var olmadı. |  |
| `vo.l728.sema` | Sema | Elveda, Arnin. |  |
| `vo.l729.arnin` | Arnin | Seni çok seviyorum, onee-san. |  |

## Ortak · çekirdek (`story.core`)

- **Portreler:** —
- **Müzik:** —
- **Boss / özel karşılaşma:** —
- **Harita varlıkları:** —

## Ortak · hanlar (`story.han`)

- **Portreler:** `portrait.arnin.normal`, `portrait.innkeeper.normal`, `portrait.sema.normal`, `portrait.waiter.normal`
- **Müzik:** —
- **Boss / özel karşılaşma:** —
- **Harita varlıkları:** —

### Ses replikleri (81)

| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |
|---|---|---|---|
| `vo.inn.paid` | Hancı | Odanız üst katta. İyi geceler. |  |
| `vo.inn.morning` | Hancı | Sabah oldu. Umarım iyi dinlenmişsinizdir. |  |
| `vo.inn.already` | Hancı | Zaten bir odanız var. |  |
| `vo.l819` | Hancı | Üzgünüm, hanımefendi. Paranızı tamamlamanız gerekiyor. |  |
| `vo.l821` | Arnin | Arabada uyuyabiliriz. |  |
| `vo.l823` | Sema | Gerekirse. |  |
| `vo.l805` | Sema | Bir gecelik oda istiyorum. |  |
| `vo.l807` | Hancı | Tek kişilik mi? |  |
| `vo.l809` | Sema | İki kişilik. |  |
| `vo.l811` | Arnin | Onee-san, pencere kenarında yatabilir miyim? |  |
| `vo.l813` | Sema | Fark etmez. |  |
| `vo.l815` | Hancı | On beş altın. Odanız üst katta. |  |
| `vo.inn.offer` | Hancı | Bir gecelik oda 15 altın. Çocuk için ekstra ücret istemem. |  |
| `vo.l825` | Hancı | Köydeki hayaletleri temizleyen sizmişsiniz. |  |
| `vo.l827` | Sema | Öyle. |  |
| `vo.l829` | Hancı | Bu gecelik oda bizden olsun. |  |
| `vo.l833` | Sema | Ne var? |  |
| `vo.l835` | Garson | Sıcak çorba, ekmek ve et yahnisi. |  |
| `vo.l837` | Arnin | Hepsinden alabilir miyiz? |  |
| `vo.l839` | Sema | Hayır. |  |
| `vo.inn.default` | Hancı | Buralarda geceleri dışarı çıkmamanızı tavsiye ederim. Son zamanlarda tuhaf şeyler oluyor. |  |
| `vo.l851` | Sema | Neden bu kadar boş burası? |  |
| `vo.l853` | Hancı | Eskiden yer bulamazdınız. Şimdi insanlar evlerinden çıkmaya korkuyor. |  |
| `vo.l855` | Sema | Hekim yüzünden mi? |  |
| `vo.l857` | Hancı | Öldüğünden beri hiçbir şey eskisi gibi değil. |  |
| `vo.l859` | Garson | Çocuğunuzu bataklıktan uzak tutun. |  |
| `vo.l861` | Sema | Benim çocuğum değil. |  |
| `vo.l863` | Arnin | Ablam! |  |
| `vo.l865` | Sema | O da değil. |  |
| `vo.l867` | Hancı | İlk kez mi başkente geliyorsunuz? |  |
| `vo.l869` | Sema | Evet. |  |
| `vo.l871` | Hancı | Cüzdanınıza dikkat edin. Burada hayaletlerden daha tehlikeli şeyler var. |  |
| `vo.l873` | Sema | Vergi memurları mı? |  |
| `vo.l875` | Hancı | Onlar da dahil. |  |
| `vo.l877` | Sema | Katedraldeki kadını duydun mu? |  |
| `vo.l879` | Garson | Her gece duyuyoruz. |  |
| `vo.l881` | Arnin | Hiç susmuyor mu? |  |
| `vo.l883` | Garson | Bazen. Ama sonra yeniden başlıyor. |  |
| `vo.l885` | Sema | Anladım. |  |
| `vo.l888` | Arnin | Onee-san, tatlı alabilir miyiz? |  |
| `vo.l890` | Sema | Önce yemeğini bitir. |  |
| `vo.l892` | Arnin | Bitirdim. |  |
| `vo.l894` | Sema | O benim tabağımdı. |  |
| `vo.l896` | Arnin | Onee-san, horluyor musun? |  |
| `vo.l898` | Sema | Hayır. |  |
| `vo.l900` | Arnin | Dün gece horluyordun. |  |
| `vo.l902` | Sema | Dün gece uyumuyordun demek. |  |
| `vo.l904` | Arnin | Çok paramız var mı? |  |
| `vo.l906` | Sema | Param var. |  |
| `vo.l908` | Arnin | Ama beraber çalışıyoruz. |  |
| `vo.l910` | Sema | Sen ne iş yapıyorsun? |  |
| `vo.l912` | Arnin | Moral veriyorum! |  |
| `vo.l914` | Sema | O zaman maaşından kesmem gerekecek. |  |
| `vo.inn.prologue.info` | Hancı | Yakındaki mağaralarda yaratıklar var. |  |
| `vo.inn.prologue.menu` | Hancı | Hoş geldiniz, yolcu. Nasıl yardımcı olabilirim? |  |
| `vo.inn.prologue.work` | Hancı | Köyün muhtarıyla konuşun. Sizin gibi birini arıyordu. |  |
| `vo.inn.prologue.bye` | Hancı | Yolunuz açık olsun. |  |
| `vo.inn.prologue.waiter` | Garson | Hoş geldiniz. Yiyecek bir şeyler ister misiniz? |  |
| `vo.inn.prologue.news` | Garson | Yakındaki mağaralarda yaratıklar var. |  |
| `vo.inn.plague.info` | Hancı | Salgından beri müşteri sayısı azalmış. |  |
| `vo.inn.plague.heard` | Garson | Geceleri eski tedavi merkezinden sesler geliyor. |  |
| `vo.inn.plague.menu` | Hancı | Hoş geldiniz, yolcu. Nasıl yardımcı olabilirim? |  |
| `vo.inn.plague.work` | Hancı | Köyün muhtarıyla konuşun. Sizin gibi birini arıyordu. |  |
| `vo.inn.plague.bye` | Hancı | Yolunuz açık olsun. |  |
| `vo.inn.plague.waiter` | Garson | Hoş geldiniz. Yiyecek bir şeyler ister misiniz? |  |
| `vo.inn.swamp.info` | Hancı | Bataklıkta çok sayıda insan kaybolmuş. |  |
| `vo.inn.swamp.heard` | Garson | İnsanlar ölmüş yakınlarının seslerini duyuyor. |  |
| `vo.inn.swamp.menu` | Hancı | Hoş geldiniz, yolcu. Nasıl yardımcı olabilirim? |  |
| `vo.inn.swamp.bye` | Hancı | Yolunuz açık olsun. |  |
| `vo.inn.swamp.waiter` | Garson | Hoş geldiniz. Yiyecek bir şeyler ister misiniz? |  |
| `vo.inn.capital.info` | Hancı | Kraliçe bir hayalet avcısı arıyor. |  |
| `vo.inn.capital.heard` | Garson | Eski general hakkında söylentiler var. |  |
| `vo.inn.capital.menu` | Hancı | Hoş geldiniz, yolcu. Nasıl yardımcı olabilirim? |  |
| `vo.inn.capital.work` | Hancı | Kraliçe bir hayalet avcısı arıyor. |  |
| `vo.inn.capital.bye` | Hancı | Yolunuz açık olsun. |  |
| `vo.inn.capital.waiter` | Garson | Hoş geldiniz. Yiyecek bir şeyler ister misiniz? |  |
| `vo.inn.cathedral.info` | Hancı | Katedral yıllardır kapalı. |  |
| `vo.inn.cathedral.heard` | Garson | Geceleri ağlayan bir kadın duyuluyor. |  |
| `vo.inn.cathedral.menu` | Hancı | Hoş geldiniz, yolcu. Nasıl yardımcı olabilirim? |  |
| `vo.inn.cathedral.bye` | Hancı | Yolunuz açık olsun. |  |
| `vo.inn.cathedral.waiter` | Garson | Hoş geldiniz. Yiyecek bir şeyler ister misiniz? |  |

## Geçici boss tanımları

| Kimlik | Ad |
|---|---|
| `boss.spriggan` | Spriggan |
| `elite.spriggan` | Elite Spriggan |
| `boss.plague_doctor` | The Plague Doctor |
| `boss.witch_young` | Genç Cadı |
| `boss.witch_middle` | Orta Yaşlı Cadı |
| `boss.witch_old` | Yaşlı Cadı |
| `boss.radanan` | Radanan |
| `boss.lacrimosa` | Lacrimosa |
| `boss.snough` | Cellat Snough |
| `boss.sir_woof` | Sir Woof |
| `boss.nalenia` | Nalenia |
| `boss.daelish_first` | Petyr Daelish |
| `boss.daelish_final` | Petyr Daelish |
| `npc.arnin` | Arnin |
| `npc.usta` | Usta |
