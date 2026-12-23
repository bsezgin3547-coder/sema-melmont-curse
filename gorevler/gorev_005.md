# Görev 005 — Sema ilk sprite entegrasyonu

AGENTS.md, RAPOR.md, docs/ASSET_SPEC.md ve motor belgelerini oku. Mevcut motoru koru.

Gerekli kullanıcı assetleri (yüklenmeden entegrasyona başlama): assets/characters/sema/sema_idle.webp ve assets/characters/sema/sema_run.webp. İkincisi 1×8 koşu atlası.

- Placeholder yerine idle sabit görseli, yatay hareket sırasında döngüsel run kullan. Sola giderken yatay çevir.
- Varsayılan 16 FPS; geliştirme F2 panelinden 12–24 FPS ayarlanabilsin. Üretimde F2 kapalı kalsın.
- Kare sınırlarını alfa üzerinden doğrula; körlemesine eşit bölme yapma. Pivot, ayak hizası ve ortak ölçeği koru; doğal dikey salınımı yok etme. Sema yaklaşık 163 cm. Fizik ve hitbox değişmesin.
- Build asset kopyalama ve tarayıcı yüklemelerini doğrula. Idle/run geçişi, döngü, yön ve görsel titreme testleri yap. Mevcut testleri ve build'i çalıştır.
- Yalnızca bu iki animasyon; yeni asset üretme. AGENTS.md rapor kurallarına uy, RAPOR.md güncelle, PR oluştur ve merge etme. Eksik testleri açıkça belirt.
