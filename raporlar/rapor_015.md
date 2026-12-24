# Görev 015 — Ghoul boyutları

24 Aralık 2026. `main` üzerinden. 011–014 numaraları açık PR'larda.

## Yapılanlar

- Asit ghoul 3 kat; standart, kırmızı, mezar ghoul ve iki mezar yarısı 2 kat (`size`, `game/packs/enemy-types.json`).
- `size` çizimi, gövde ve vuruş kutusunu, saldırı mesafelerini, sıçramayı, mermi çıkış noktasını ve adım hızını ölçekler (`engine/animation.js`, `actor.js`, `validate.js`, `game/draw.js`). Can, hasar ve hız değişmedi.

## Kararlar

- Büyütülmüş vuruş kutusu eski konumundan yeni konumuna kadar uzanır. Yalnız ölçeklenince tekme Sema'nın başının üstünden geçiyor, dibinde duran Sema da hasar almıyordu.
- `min` ve `range` mesafelerine gövdedeki genişleme payı eklendi.

## Testler

- `npm test`: 48/48 (yeni `ghoul_size.test.js`: boyutlar ve büyütülmüş her vuruşun Sema'ya isabeti).
- `npm run build`, `browser.py`, `viewport.py`, `enemy_browser.py` (Chromium) geçti.
- Asit tükürük topu tarayıcı koşusunda görülmedi; simülasyonda 130–220 mesafede atılıp isabet etti.

## Açık konular

- Denge hissi insan eliyle sınanmadı. Büyük ghoul'lar daha uzaktan vuruyor ve daha kolay vuruluyor.
- PR #8 birleşirse hikâyedeki ghoul karşılaşmaları da büyük görünür.
