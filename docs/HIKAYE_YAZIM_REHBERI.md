# Hikâye yazım rehberi (TXT, format 1)

Bu dosyayı ve `ICERIK_KATALOGU.txt` dosyasını bir yapay zekâ sohbetine ver; ondan yalnızca TXT hikâye dosyası iste. Dosya oyun yöneticisinden yüklenir, kod gerekmez.

## Yapay zekâya kurallar
- Yalnızca katalogda bulunan ID'leri kullan. ID uydurma.
- Katalogda olmayan mekanik, boss davranışı ya da komut yazma. Motor bunları yapamaz.
- Çıktı düz metin olsun; JSON ya da JavaScript yazma.
- Her akış bir `@son` ile bitmeli.
- Kimliklerde boşluk ve Türkçe karakter kullanma (`kuzey_yolu`); ekranda görünen metinler serbesttir.

## Başlık (zorunlu)
```
@format 1
@hikaye karanlik-vadi
@baslik Karanlık Vadi
@oyuncu character.sema
@baslangic giris
```
`# ...` ve `// ...` satırları yorumdur. Boş satırlar serbesttir.

## Sahneler
```
== giris | ad: Köy meydanı
@harita s00.village
hanci: Kuzey yolunda bir yaratık görülmüş.
devam: gorev
```
Sahnedeki satırlar sırayla çalışır. `devam: sahne` sahne bitince geçer. `@git sahne` hemen geçer.

## Diyalog
```
sema: Ne zamandır orada?
anlatici: Rüzgâr kapıyı çarptı.
* Bu da anlatıcı/sahne betimlemesidir.
hanci: {name}, dikkatli ol. | duygu: sad | yan: sol | bakis: sag
```
`{name}` oyuncunun adıdır. Metinde `|`, `;` karakterleri için `\|`, `\;`; satır sonu için `\n` yaz.

Replik alanları (hepsi isteğe bağlı): `duygu:` (portre adını da belirler), `portre:` (ya da `yok`), `yan: sol|sag`, `bakis: sol|sag`, `ja:` Japonca metin, `ses:` ses kimliği, `ad:` ekranda görünen ad, `kosul:`, `degilse:` (koşul tutmazsa gidilecek düğüm), `sonraki:` (düğüm), `id:` (bu repliğin kimliği).

Yeni konuşmacı:
```
@konusmaci hanci | ad: Yaşlı Hancı | yan: sol | portre: portrait.innkeeper
```
Portre görseli `portre.duygu` biçiminde aranır (`portrait.innkeeper.normal`).

## Seçimler
```
hanci: Gider misin?
> Araştıracağım. | git: gorev
> Ne verirsin? | kosul: altin>=10 | etki: @sayi pazarlik +1
> Hayır. | git: ayril | etki: @bayrak reddetti
hanci: Peki, elli altın.
```
- `git:` sahne kimliğine (ya da diyalog düğümüne) atlar.
- `git:` yoksa cevap bir sonraki repliğe devam eder; dallar böylece yeniden birleşir.
- `etki:` yalnız anlık komutlar alır (`bayrak`, `bayrak-sil`, `odul`, `al`, `kese`, `hasar`, `iyilestir`, `esya`, `sayi`, `gorev-baslat`). Birden çok komut `;` ile ayrılır.
- `ton:` cevap tonu, `ses:`, `ja:`.
- En az bir cevap koşulsuz olsun.

Bir repliğin altına `etki: @bayrak adi` yazılırsa replik gösterilirken çalışır.

Ayrı diyalog blokları: `:: blok_kimligi` satırı ve altında replikler. Sahnede `@konus blok_kimligi` ya da seçimde `git: blok_kimligi` ile çağrılır. `@sirayla a, b, c` her çağrıda sıradaki görülmemiş bloğu gösterir.

## Koşullar
| Yazım | Anlamı |
| --- | --- |
| `bayrak_adi` | bayrak açık (görev bitince görev kimliği de bayrak olur) |
| `degil a` | değil |
| `a ve b`, `a veya b`, `( ... )` | birleşim |
| `altin>=15` | yeterli altın |
| `cesaret>=2` | sayısal değişken (`>= <= > < = !=`) |
| `gorev:kimlik` | görev tamamlandı |
| `harita:s00.cave1` | oyuncu o haritada |
| `x>=600` | oyuncu o noktayı geçti |

Her komut satırına `| kosul: ...` eklenebilir; koşul tutmazsa komut atlanır.

## Ortak haritalar ve NPC'ler
Yeni oyunlarda ortak haritaların kapıları açıktır ve NPC'ler nötr tek satır söyler. Gerekirse başlık satırlarının yanına yaz:
```
@npc-diyalog npc.muhtar.ch00 muhtar_selam     (bu NPC konuşunca bu blok açılır)
@kapi s00.village s00.cave1 | kosul: kapi_acik   (kapı bayrak olana kadar kilitli)
@harita-bos s00.cave2                          (haritadaki hazır düşman/NPC'leri kaldırır)

:: muhtar_selam
muhtar: Hoş geldin.
```

## Komutlar
| Komut | İşlev |
| --- | --- |
| `@harita id \| nokta: start` | harita yükler (`@yol id` aynı şeydir) |
| `@baslik-ekrani Metin \| alt: Alt metin \| sure: 3 \| siyah: evet` | bölüm başlığı |
| `@bekle-sure 2` | saniye bekler |
| `@muzik id` / `@muzik kapali` | müzik |
| `@dusman id \| adet: 4 \| x: 700 \| y: 460 \| etiket: ad` | düşman çağırır |
| `@bekle dusmanlar_olduruldu` | `@dusman` ile çağrılanlar ölene kadar |
| `@boss id \| x: 800` | boss çağırır; kendi arenası olan boss (ör. `boss.lacrimosa`) savaşını baştan sona yürütür |
| `@bekle boss_olduruldu` | boss ölene kadar |
| `@npc id \| x: 600 \| etiket: ad` | NPC yerleştirir |
| `@bekle-oldur etiket \| yazi: Hedef \| yenilirsen: sahne` | yenilgide başka sahneye geçer |
| `@bekle-oldur etiket \| can-altinda: 0.5 \| oyuncu-yenilirse` | senaryo savaşı: boss canı %50'ye inince ya da oyuncu yenilince devam eder |
| `@bekle-konus npc_id \| yazi: Muhtarla konuş` | oyuncu NPC ile konuşana kadar (NPC haritada olmalı) |
| `@bekle harita:s00.cave2 \| yazi: İçeri gir` | koşul sağlanana kadar; oyuncu kapılardan yürür |
| `@bayrak ad`, `@bayrak-sil ad` | bayrak |
| `@sayi ad +1` / `-1` / `=5` | sayısal değişken |
| `@odul altin:500, ruh:20` | ödül |
| `@al altin:15` | altın alır |
| `@kese altin:0, ruh:0` | miktarı ayarlar |
| `@hasar 20` ya da `@hasar \| oran: 0.1` | senaryo hasarı (öldürmez) |
| `@iyilestir` | canı doldurur |
| `@esya potion \| adet: 2` | eşya verir (`adet: -1` alır) |
| `@sinematik id` | sinematik oynatır |
| `@son kimlik \| baslik: Ekranda yazan` | hikâyeyi bitirir |

Kurallar: `@bekle dusmanlar_olduruldu` aynı sahnede `@dusman` ister. `@bekle-konus` ve kapıdan yürüme beklemeleri için hedefe o haritadan kapıyla ulaşılabilmelidir (katalogdaki "kapılar").

## Görevler
```
@gorev magara | ad: Mağarayı temizle | odul-altin: 100 | odul-ruh: 50
- asama: kill ghoul.standard 3 | yazi: Ghoulları yen
- asama: flag magara_guvenli | yazi: Derinliğe in
```
`@gorev` görevi tanımlar ve başlatır. Yalnız tanım için `@gorev-tanim`, sonradan başlatmak için `@gorev-baslat kimlik`. Aşama türleri: `kill düşman`, `discover harita`, `talk düğüm`, `flag bayrak`, `enter`/`exit tetik`. Sayı tekrar adedidir. Aşamalar sırayla ilerler; bütün aşamalar bitince ödül bir kez verilir.

## Sinematik
```
@sinematik-tanim zafer | bayrak: zafer_izlendi
- kare: 1 | not: Sema mağaradan çıkar | sure: 3 | yazi: Sessizlik. | yakinlik: 0.1
```
Görseli olmayan kare, not metniyle yer tutucu gösterir.

## Birden fazla dosya
Dosyalar yüklendikleri sırayla okunur; sahne ve düğüm kimlikleri hepsinde tekildir, `devam:` ve `git:` dosyalar arasında çalışır. Başlık satırları bir kez (ilk dosyada) yazılır. Öneri: `bolum_01.txt`, `bolum_02.txt`.

## Geçerli / geçersiz
```
@dusman ghoul.standard | adet: 2      geçerli
@dusman goblin                        geçersiz: katalogda yok
> Tamam | git: olmayan_sahne          geçersiz
@bekle dusmanlar_olduruldu            geçersiz: sahnede @dusman yoksa
== giris  (iki kez)                   geçersiz: yinelenen kimlik
```

## Hikâyeyi güncelleme
Aynı `@hikaye` kimliğiyle düzeltilmiş TXT dosyalarını yeniden yükle. Sahne kimliklerini değiştirme: kayıtlar sahne kimliğine bağlıdır. Hata varsa eski sürüm korunur.
