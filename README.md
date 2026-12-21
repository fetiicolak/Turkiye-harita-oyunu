# Türkiye Harita Oyunu

[![GitHub Pages](https://github.com/fetiicolak/Turkiye-harita-oyunu/actions/workflows/pages.yml/badge.svg)](https://github.com/fetiicolak/Turkiye-harita-oyunu/actions/workflows/pages.yml)
[![Lisans: All Rights Reserved](https://img.shields.io/badge/Lisans-All_Rights_Reserved-7a1f1f.svg)](LICENSE)

![Türkiye Harita Oyunu sosyal paylaşım kapağı](dist/assets/linkedin-preview.png)

Türkiye'nin 81 ilini dört farklı oyunla öğrenebileceğiniz; telefon, tablet ve bilgisayarda çalışan, kurulabilir ve çevrimdışı kullanılabilir bir PWA.

[Oyunu oyna](https://fetiicolak.github.io/Turkiye-harita-oyunu/) · [Kısa demo videosu](docs/demo/turkiye-harita-oyunu-linkedin.mp4) · [LinkedIn paylaşım metni](docs/linkedin-post.md) · [GitHub paylaşım paketi](docs/github-share.md)

## Öne çıkanlar

- Gerçek il sınırlarından tarayıcıda oluşturulan etkileşimli SVG Türkiye haritası
- Dört farklı oyun modu ve 81 ilin tamamı
- Kullanıcının **Başla** düğmesiyle kontrol ettiği süre
- Süreyi durdurma, devam ettirme ve kapatma
- Kişisel rekorları cihazda saklama ve görüntüleme
- Oyun seçme ekranından 81 ilin adını ve plaka kodunu gösteren örnek haritayı inceleme
- Sonucu telefonun paylaşım menüsüyle paylaşma veya panoya kopyalama
- Klavye, fare, dokunmatik ekran ve tablet kaydırma desteği
- PWA olarak kurulum ve çevrimdışı çalışma

## Dört oyun modu

- **Seç & Bil:** Haritada bir ile dokunun ve ilin adını tahmin edin.
- **81'i Doldur:** Bildiğiniz il isimlerini yazarak dilsiz haritayı doldurun.
- **Dinle & Bul:** Sesli söylenen ili haritada seçin. Üç yanlış seçimden sonra doğru konum parlar.
- **Plaka Ustası:** 1–81 arasındaki plaka kodlarını doğru illerle eşleştirin.

`Afyon`, `Urfa`, `Antep`, `Maraş`, `İçel`, `İzmit` ve `Adapazarı` gibi yaygın kısa veya eski kullanımlar da kabul edilir.

## Ekran görüntüleri

| Oyun seçimi | Oyun ekranı |
| --- | --- |
| ![Dört oyun modu](docs/screenshots/oyun-secimi.png) | ![81'i Doldur oyun ekranı](docs/screenshots/oyun-ekrani.png) |

### Mobil görünüm

![Mobil oyun seçimi](docs/screenshots/mobil-oyun-secimi.png)

## Süre, kayıt ve paylaşım

Bir oyunu seçtikten sonra sol paneldeki **Başla** düğmesi süreyi ve oyun etkileşimlerini etkinleştirir. Oyun tamamlandığında süre cihazın yerel tarayıcı depolamasına kaydedilebilir ve **Kişisel Rekorlarım** penceresinden görüntülenebilir.

Oyunu erken bitirirseniz tamamlanan ve eksik kalan iller gösterilir. **Sonucu paylaş** düğmesi Web Share API destekli cihazlarda paylaşım menüsünü açar; diğer tarayıcılarda sonucu ve oyun bağlantısını panoya kopyalar.

Kayıtlar sunucuya gönderilmez ve hesap gerektirmez.

## Teknolojiler

- HTML5, CSS3 ve Vanilla JavaScript
- SVG ve GeoJSON
- Service Worker ve Web App Manifest
- Web Speech API, Web Share API ve Local Storage
- GitHub Actions ve GitHub Pages
- Playwright ile masaüstü, mobil ve tablet smoke testleri

## Yerel geliştirme

```powershell
npm install
npx playwright install chromium
npm start
```

Statik ve tarayıcı kontrollerinin tamamını çalıştırmak için:

```powershell
npm test
```

README ekran görüntülerini ve LinkedIn demo videosunu yeniden üretmek için:

```powershell
npm run capture:showcase
```

Teknik kararların geçmişi [Chat.md](Chat.md) dosyasında tutulur.

## Geri bildirim ve katkı

Bir hata bulduysanız veya geliştirme öneriniz varsa [yeni bir GitHub Issue açabilirsiniz](https://github.com/fetiicolak/Turkiye-harita-oyunu/issues/new). Hata bildiriminde kullandığınız cihazı, tarayıcıyı ve mümkünse ekran görüntüsünü eklemeniz sorunun daha hızlı incelenmesini sağlar.

## Veri ve görsel kaynakları

- İl sınırları: OpenStreetMap katkıcıları ve `theaiagent/turkiye_iller_geojson` (ODbL 1.0).
- Atatürk portresi: `maliozer/ataturk_blackwhite_portrait` (MIT).
- Dinle & Bul il seslendirmeleri: [ElevenLabs](https://elevenlabs.io) ile üretilmiştir (Voice Design ile oluşturulan "Türk Spiker" sesi).
- Projeye özel kapaklar, sosyal önizleme ve uygulama ikonları: OpenAI ImageGen.

## Lisans

Bu lisans değişikliğini içeren commit ve sonraki sürümlerde Feti Çolak'a ait özgün kaynak kod [All Rights Reserved](LICENSE) kapsamındadır. Önceki commitlerde MIT Lisansı ile verilmiş haklar geçerliliğini korur; değişiklik ileriye dönüktür. Harita verisi, üçüncü taraf yazılım ve görseller kendi lisanslarına tabidir.
