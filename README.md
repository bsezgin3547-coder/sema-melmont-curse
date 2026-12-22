# Sema Melmont Curse

HTML5 tarayıcıları için planlanan 2.5D yandan ilerlemeli karanlık fantastik aksiyon RPG. Sema köyler arasında yolculuk eder, iz sürer ve hayaletlerle savaşır. Ghost Engine, farklı oyunlarda da kullanılacak motorun çalışma adıdır.

**Görev 01** yalnızca şartnameleri ve dizin yapısını içerir. [Güncel rapor](RAPOR.md) kapsamı ve eksik girdileri listeler.

## Kurulum ve kontrol

Depoya erişimi olan bir hesap ve Git yeterlidir. Paket kurulumu gerekmez.

```sh
git clone https://github.com/bsezgin3547-coder/sema-melmont-curse.git
cd sema-melmont-curse
git show --check HEAD
git ls-files
```

İnceleme sırasında ilgili PR dalına geçerek kontrolleri orada çalıştır. Yerel değişiklikleri hazırladıktan sonra `git diff --cached --check` ile boşluk hatalarını denetle. [Test planı](docs/TEST_PLAN.md) belge kontrollerini ve gelecekteki motor testlerini ayırır.

## Çalıştırma ve build

Henüz HTML giriş noktası, oyun, test koşucusu veya build komutu yok. Motor eklendiğinde ES modülleri yerel HTTP üzerinden sunulacak. Build sırasında içerik manifesti doğrulanacak ve dağıtım paketinden geliştirme araçları çıkarılacak. Gerçek komutlar araç seçildiğinde burada belgelenecek.

## Depo haritası

| Dizin | Sorumluluk |
| --- | --- |
| engine/ | [Teknik şartname](docs/ENGINE_SPEC.md) kapsamındaki genel sistemler |
| game/ | [Mekanikler](docs/GAME_DESIGN.md), [hikâye](docs/LORE.md) ve oyuna özgü veriler |
| assets/ | [Veri standartlarına](docs/ASSET_SPEC.md) uygun medya |
| editor/ | İçerik düzenleme arayüzleri |
| tools/ | Manifest, doğrulama, dönüştürme ve geliştirme servisleri |
| tests/ | Kabul senaryoları için testler ve örnek girdiler |
| docs/ | Şartnameler ve [karar kayıtları](docs/DECISIONS.md) |
| reference/ | İleride sağlanacak eski format örnekleri ve araçlar |

Katkı öncesi [depo kurallarını](AGENTS.md) oku. Boş dizinlerdeki .gitkeep dosyalarını ilk gerçek içerikle kaldır.
