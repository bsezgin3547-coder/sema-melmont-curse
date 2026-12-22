# Sema Melmont Curse — Güncel durum

Ghost Engine ile hazırlanan altı sahneli sandbox tarayıcıda oynanabiliyor. PR #4 için GitHub Actions verify kontrolü Ubuntu 24.04 üzerinde geçti. Node 24 ile 24 test ve üç Chromium senaryosu başarılı oldu. Üretim paketi `dist/`, F2 içeren statik geliştirme paketi `dist-dev/` altında oluşturuluyor.

## Tamamlanan sistemler

- Canvas 2D çizimi, kamera, fizik, giriş profilleri, sprite ve rig animasyonu
- Savaş, düşman davranışları, boss fazları, harita geçişleri ve at arabası yolculuğu
- Diyalog, görevler, sinematikler, envanter, ruh çarkı, perkler ve yedekli kayıt
- F2 paneli, içerik editörleri ve yerel ses simülasyonu

## Açık sorunlar

- Geliştirme adresinin yayını için gerçek Cloudflare Access doğrulaması bekleniyor.
- Eski rig dosyaları ve fiziksel gamepad uyumluluğu henüz doğrulanmadı.
- Animasyon harmanlama, genel davranış grafiği ve eski kayıt dönüşümleri eksik.
- Nihai hikâye, görseller, dua tasarımları ve canlı ses üretimi bekliyor.

[Son ayrıntılı rapor — PR #4 CI düzeltmesi](raporlar/rapor_004.md)
