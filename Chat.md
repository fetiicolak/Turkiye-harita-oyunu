# Proje Karar Günlüğü

Bu dosya, geliştirme sırasında alınan önemli teknik ve ürün kararlarını sonraki çalışmalarda korumak için tutulur. Yeni bir karar mevcut davranışı değiştirdiğinde bu günlük de güncellenmelidir.

## Temel kararlar

- Proje, bağımlılık gerektirmeyen statik HTML, CSS ve JavaScript olarak geliştirilir. Yayın çıktısı `dist/` klasörüdür.
- Uygulama GitHub Pages üzerinden public olarak yayımlanır ve PWA olarak kurulabilir.
- Harita, `dist/assets/turkiye_iller.geojson` içindeki 81 ilin gerçek sınırlarından tarayıcıda SVG olarak oluşturulur.
- Oyunların tamamı klavye, fare ve dokunmatik ekranla kullanılabilir olmalıdır.
- Masaüstünde oyun ekranı tek görünüm alanına sığar; küçük ekranlarda içerik gerektiğinde dikey akabilir.
- Oyun ekranı önce hazır durumda açılır. Zamanlayıcı ve oyun etkileşimleri yalnızca sol paneldeki `Başla` düğmesine basılınca etkinleşir; kullanıcı süreyi daha sonra durdurabilir, devam ettirebilir veya tamamen kapatabilir.
- Ana sayfa, Atatürk sayfası, oyun seçimi ve oyun ekranı tarayıcı geçmişine yazılır. Böylece görünür geri düğmeleriyle birlikte tarayıcının geri/ileri düğmeleri de çalışır.
- Tanıtım ekranlarının gezinme düğmeleri sağ üstte `Önceki sayfa` ve `Sonraki sayfa` adlarıyla gösterilir. İlk ve son tanıtım ekranındaki geçersiz yön devre dışı bırakılır.
- Şehir cevaplarında açılır öneri listesi kullanılmaz. Yaygın kısa/eski adlar (`Afyon`, `Urfa`, `Antep`, `Maraş`, `İçel`, `İzmit`, `Adapazarı`) doğru il ile eşleştirilir.
- Tamamlanan süreler yalnızca kullanıcı onayıyla ve en fazla son 50 kayıt olacak şekilde cihazın yerel tarayıcı depolamasına kaydedilir. Sıralama gönderimi bundan ayrıdır.
- Oyun ekranındaki `Çıkış` düğmesi üç yol sunar: mevcut oyuna devam etme, kaydetmeden oyun seçimine dönme veya mevcut ilerlemeyi erken sonuçlandırma. Erken sonuçta eksik iller açıklanır ve kayıt onayı verilirse süreyle birlikte tamamlanan/eksik il bilgileri de cihazda saklanır.
- Oyun henüz `Başla` düğmesiyle başlatılmadıysa `Çıkış` doğrudan oyun seçimine döner; kaydedilecek ilerleme olmadığı için çıkış seçenekleri gösterilmez.
- İl adları tüm oyun modlarında SVG erişilebilir başlıklarıyla imleç üzerine gelindiğinde gösterilir.
- Mobil tanıtım ekranlarında sola kaydırma ileri, sağa kaydırma geri gezinir. Gezinme düğmelerinde bu hareketler alt açıklama olarak yer alır.
- PWA ikonu ve favicon, kuzey yarım küreden Türkiye'ye odaklanan aynı kare küre görselinin 512, 192 ve 64 piksel PNG türevleridir.
- LinkedIn ve diğer sosyal ağ bağlantı önizlemeleri için 1200×627 piksel özel kapak ve Open Graph/Twitter Card meta etiketleri kullanılır.
- Süre kayıtları oyun seçme ekranındaki `Kişisel Rekorlarım` penceresinde son 20 sonuç ve her modun en iyi tamamlama süresiyle gösterilir.
- `Kişisel Rekorlarım` düğmesi sayfa gezinmesiyle çakışmaması için oyun kartlarının altındaki orta alanda konumlandırılır; tablet ve telefonda sütun yapısına göre ortalanır.
- Sonuç ekranı Web Share API ile cihazın paylaşım menüsünü açar; desteklenmeyen tarayıcılarda sonuç metni ve oyun bağlantısı panoya kopyalanır.
- Playwright smoke testleri ana akışı, dört oyun modunu, başlamamış oyundan çıkışı, rekorları, tablet kaydırmasını, sosyal meta etiketlerini ve 81 il tamamlamasını sınar. GitHub Pages yayını bu testler geçmeden yapılmaz.
- README vitrini gerçek uygulama ekran görüntüleri ve kısa, hızlı tempolu MP4 demo içerir. Demo; sabit bir soru açılışını, temel ekranları, Örnek Harita'yı, oynanışı ve bağlantılı kapanış kartını gösterir. Lisans değişikliğinden itibaren özgün kaynak kod All Rights Reserved kapsamındadır (önceki commitlerdeki MIT hakları korunur); harita verisi ve üçüncü taraf görseller kendi lisanslarını korur.
- Ana sayfa ve Atatürk arka planları WebP olarak önceden yüklenir; PNG dosyaları uyumluluk yedeğidir. Atatürk ekranı portre çözülüp harita çizilmeden gösterilmez.
- Oyun seçme ekranındaki `Örnek Harita`, oyun akışından bağımsız bir başvuru görünümüdür; 81 ilin adı ve plaka kodu aynı haritada gösterilir, süre ve skor başlatılmaz.
- Dinle & Bul'da il adları `dist/assets/sesler/01.mp3` … `81.mp3` dosyalarından çalınır. Dosyalar ElevenLabs Voice Design ile oluşturulan "Türk Spiker" sesiyle (`eleven_multilingual_v2`, stability 0.6, similarity 0.85, 64 kbps MP3) bir kez üretilmiştir; ücretsiz plan gereği README'de ElevenLabs kaynak olarak belirtilir. Ses dosyaları çevrimdışı önbelleğe alınır.
- Iğdır (`76.mp3`) doğru yazımla "İğdır" diye okunduğu için küçük harfle `ığdır.` metni ve `eleven_flash_v2_5` modeliyle yeniden üretilmiştir. Yeniden seslendirmede bu istisna korunmalıdır.
- Kullanıcı dinlemesinde telaffuzu hatalı bulunan 36 il (Adana, Bitlis, Giresun, Bayburt, Erzincan, Kocaeli, Karaman, Afyonkarahisar, Kilis, Isparta, Amasya, Aksaray, Tunceli, Bolu, Kastamonu, Rize, Ardahan, Hatay, Gaziantep, Artvin, Batman, Manisa, Karabük, Yozgat, Mardin, Sakarya, Hakkâri, Kars, Mersin, Samsun, Erzurum, Malatya, Tokat, Siirt, Sivas, Van) küçük harfli metin ve `eleven_v3` modeliyle yeniden üretildi; baştaki ve sondaki sessizlik ffmpeg `silenceremove` ile kırpıldı. Artvin, ses bozukluğu nedeniyle birkaç denemeden seçildi. Yeniden seslendirmede önce bu yöntem kullanılmalı ve sonuç kulakla kontrol edilmelidir.
- İkinci dinlemede Yalova, Tokat, Mardin, Aydın ve Bilecik de `eleven_v3` ile 3'er deneme üretilerek kulakla seçildi.
- Ses dosyası çalınamazsa yedek olarak cihazın Türkçe sesi kullanılır: Dinle & Bul, cihazdaki Türkçe sesler arasından en kaliteli olanı (Natural/Neural/Online, Google, Yelda vb.) otomatik seçer; uygun ses yoksa tarayıcının varsayılan Türkçe sesi kullanılır.
- Hesap isteğe bağlıdır: misafirler hesapsız oynar ve rekorları cihazda kalır. Giriş yalnızca Google iledir; sıralamada e-posta değil, oyuncunun seçtiği takma ad görünür.
- Hesap ve sıralama kodu `dist/account.js` içindedir ve oyunla yalnızca `oyun-bitti` olayı üzerinden konuşur. `dist/config.js` boşsa arayüz gizli kalır ve oyun aynen çalışır. Bu dosyaya yalnızca publishable anahtar yazılır; `npm run check` diğer anahtarları reddeder.
- Girişli oyuncunun yalnızca 81/81 tamamlanan ve süresi hiç kapatılmamış oyunları sunucuya otomatik gönderilir. Girişsiz oyuncunun süresi, giriş sırasında en fazla 30 dakika `sessionStorage` içinde bekletilir.
- Google girişi PKCE akışını kullanır; örtük akış, ekran geçmişinin kullandığı `#` adresleriyle çakışır.
- Gizlilik politikası ve KVKK metni `dist/gizlilik.html` sayfasındadır; ana sayfadan ve hesap pencerelerinden bağlanır. Toplanan veri veya kullanılan hizmet değişirse metin ve tarihi güncellenmelidir. Hesap silme talepleri e-postayla alınır.
- Oyun süresi milisaniye olarak biriktirilir. Saniyeye yuvarlayarak biriktirmek, sık durdurup devam ederek süreyi kısaltmaya izin veriyordu.
- Supabase istemcisi (2.121.0) çevrimdışı PWA için CDN yerine `dist/vendor/` altında tutulur.
- Süre kapalıyken kaydedilen sonuçlarda süre saklanmaz (`seconds: null`) ve bu kayıtlar en iyi süre hesabına girmez.
- `#oyun` adresi oyun seçilmeden açılırsa (yenileme, doğrudan bağlantı, geri/ileri) oyun seçimi ekranına yönlendirilir.
- Süre durdurulduğunda harita, plaka tahtası, cevap alanı ve ses düğmesi kilitlenir; böylece süre dururken cevap verilemez. Süre oyun sırasında bir kez kapatılırsa yeniden açılsa bile o oyunun süresi rekor sayılmaz (`seconds: null`).
- Sosyal önizleme görseli (`linkedin-preview.png`) çevrimdışı önbelleğe alınmaz; oyun için gerekli değildir.
- `npm run check` yalnızca yayın için gereken dosyaları zorunlu tutar; README/LinkedIn vitrin dosyaları eksikse uyarı verir, yayını durdurmaz.
- CI testleri pull request'lerde de çalışır; GitHub Pages yayını yalnızca `main`'e push'ta ve testler geçince yapılır. CI, yalnızca vitrin videosu için gereken `ffmpeg-static` indirmesini `--ignore-scripts` ile atlar.
- PWA önbelleği güncellemelerde sürümlenir ve uygulama dosyalarında ağ öncelikli strateji kullanılır. Bu karar, eski JavaScript’in oyunları bozmasını önlemek içindir.

## Görsel kararlar

- Ana kapakta Türkiye’ye odaklanan küre görseli kullanılır.
- Büyük `TÜRKİYE` yazısı koyu zümrüt yeşili, altın kenarlı ve kabartmalı görünür.
- Atatürk sayfası mevcut lisanslı portreyi, gerçek il sınırlarından üretilen Türkiye haritasıyla birlikte kullanır.
- Favicon ve uygulama ikonu yazısızdır: kare çerçeve içinde kuzey yarım küreden görülen kürede Türkiye belirgin bir sınır ve arazi vurgusuyla merkezlenir.
- Mobil kapak, yatay masaüstü görselini zorla ölçeklemek yerine aynı tasarımın 941×1672 piksel dikey varyantını kullanır. Görsel `cover` ile tüm ekranı doldurur; Türkiye batıdan doğuya güvenli kadraj içinde kalır ve boş bant oluşmaz. Atatürk ekranındaki Türkiye SVG'si genişliği değişmeden portre üzerinde sola taşınmıştır.
- Gezinme düğmelerindeki `Sağa kaydır` ve `Sola kaydır` yardımcı metinleri masaüstünde gizlenir; dokunmatik/kaba işaretçili cihazlarda (`any-pointer: coarse`) gösterilir.
- Kaydırma desteği ekran genişliğine değil dokunmatik giriş (`ontouchstart` / `maxTouchPoints`) desteğine göre çalışır; böylece tabletler de kapsanır.
- 1180 piksele kadar dikey tabletler mobil kapak görselini kullanır. Telefonda ana sayfa alt dolgusu `4vh` değerine indirilerek metin grubu ekranın altındaki boş alanı dolduracak şekilde aşağı taşınır.

## Hata kayıtları

- 2026-11-20: Sonuç penceresi oyun başında görünüyordu. Neden, `.finish-dialog` sınıfındaki `display: grid` kuralının HTML `hidden` niteliğini ezmesiydi. `.finish-dialog[hidden] { display: none !important; }` kuralıyla düzeltildi ve otomatik kontrole eklendi.
- 2026-11-20: Plaka oyununda doğru cevaptan sonra ilk eksik plakaya dönülüyordu. Sonraki seçim, cevaplanan plakadan sonraki ilk eksik kodu bulacak; listenin sonunda gerekirse başa saracak şekilde değiştirildi.

- 2026-12-21: Dinle & Bul'da doğru cevaptan sonraki kısa bekleme sırasında aynı ile tekrar tıklanınca ses ve sıradaki il iki kez tetikleniyordu. Mevcut il tamamlandıysa tıklama yok sayılıyor.
- 2026-12-21: Service worker, hata dönen sayfa cevaplarını da `index.html` olarak önbelleğe yazabiliyordu. Artık yalnızca `response.ok` cevaplar saklanıyor.

## Bakım notu

Önemli mimari, yayın, kullanıcı deneyimi veya veri kararı alındığında bu dosyaya tarihli kısa bir madde eklenmelidir.
