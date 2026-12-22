# Devir notu: hesap ve sıralama sistemi

Bu not, bulut oturumunda yapılan işi yerel oturuma devretmek için yazıldı (22 Aralık 2026). Yeni oturum önce bu dosyayı, `Chat.md`'yi ve `supabase/schema.sql`'i okumalı.

## Şu ana kadar yapılanlar (canlıda)

- İnceleme düzeltmeleri, görsel küçültme, CI'nin PR'larda test çalıştırması.
- Hile koruması: süre dururken harita, plaka tahtası, cevap alanı ve ses kilitli. Oyun sırasında süre kapatılırsa o oyunun süresi rekor sayılmaz (`seconds: null`).
- Dinle & Bul: 81 il ElevenLabs ile seslendirildi (`dist/assets/sesler/NN.mp3`). Ayrıntılar ve il bazındaki istisnalar `Chat.md`'de.
- Önbellek sürümü şu an `v19`. Uygulama dosyalarından birini değiştirince `dist/sw.js`, `dist/index.html` ve `scripts/check.mjs` içindeki sürüm birlikte artırılmalı.

## Branch durumu

- Çalışma branch'i: `claude/beautiful-ramanujan-u4d3ql`.
- `main`'de olmayan tek şey: `supabase/schema.sql` ve bu not. İkisi de yalnızca bu branch'te.

## Kararlar (kullanıcıyla konuşuldu)

- **Misafir + hesap:** Misafirler bugünkü gibi hesapsız oynar, rekorları cihazda kalır. Hesap açanların süreleri sunucuya gider ve her oyun için **ilk 10** sıralamasına girer.
- **Giriş yöntemi: yalnızca Google.** E-postayla giriş istenmedi, çünkü Supabase'in dahili e-posta servisinde saatlik gönderim sınırı var ve yanlış adres veya kod sorunları yaşanıyor.
- **Sıralamada görünen ad:** E-posta değil, oyuncunun seçtiği takma ad.
- **Supabase projesi yeni bir Supabase hesabında olacak.** Kullanıcının mevcut Supabase hesabı ücretsiz planda ve 2 aktif proje sınırı dolu:
  - Günce: aktif ve gerçekten kullanılıyor (listeler, harcamalar, push bildirimleri, zamanlanmış görevler). Duraklatılmamalı.
  - Puzzle-Uygulaması: aktif. Kullanıcı harita oyununu bununla karıştırmak istemiyor. Bu projeye dokunulmamalı.
  - KPSS-Uygulaması: zaten duraklatılmış.
  - Aynı hesapta yeni organizasyon denendi, sınır yine engelledi.
- **Yeni hesap:** Kullanıcı yeni bir Supabase hesabı açtı. Projenin bu hesaptaki **"colak"** adlı organizasyonun içine kurulması isteniyor. Önerilen ayarlar:
  - Proje adı: `turkiye-harita-oyunu`
  - Bölge: Central EU (Frankfurt)
  - Veritabanı şifresi: Kullanıcı kendisi belirleyip saklamalı, sohbete yazılmamalı.
- **Domain:** Hesap sistemi bittikten sonra konuşulacak. Kullanıcı `birliktepuzzle.com` altında alt alan adı istemiyor, oyun için ayrı bir domain alınacak. Domain değişince `dist/app.js` içindeki paylaşım URL'si, `dist/index.html` içindeki Open Graph/Twitter adresleri ve Supabase'in yönlendirme adresleri güncellenmeli.

## Sıradaki adımlar

1. **Supabase projesini kur.** Yeni hesapta, "colak" organizasyonunda. Kullanıcı bu iş için tarayıcı kontrolünü tercih etti.
2. **Veritabanını kur.** `supabase/schema.sql` dosyasını SQL Editor'de çalıştır. Dosya tekrar çalıştırılabilir. Yerel PostgreSQL'de (PGlite) şu senaryolar test edildi ve beklendiği gibi sonuç verdi:
   - doğru gönderim kaydediliyor;
   - çok sık gönderim, imkânsız süre ve geçersiz mod reddediliyor;
   - tabloya doğrudan yazma ve güncelleme engelleniyor;
   - başkasının profilini oluşturma ya da değiştirme engelleniyor;
   - takma ad biçimi ve büyük/küçük harf duyarsız benzersizlik çalışıyor;
   - misafir gönderimi reddediliyor, sıralama misafire açık.
3. **Google girişi:**
   - Google Cloud Console'da bir OAuth istemcisi (Web application) oluştur. Yetkili yönlendirme adresi: `https://<proje-ref>.supabase.co/auth/v1/callback`.
   - Supabase'te **Authentication → Providers → Google**'ı aç, istemci kimliğini ve gizli anahtarını gir. Gizli anahtar sohbete yazılmamalı, kullanıcı kendisi girmeli.
   - **Authentication → URL Configuration:**
     - Site URL: `https://fetiicolak.github.io/Turkiye-harita-oyunu/`
     - Redirect URL'leri: aynı adres ve yerel geliştirme için `http://127.0.0.1:4173/`.
4. **İstemci entegrasyonu (`dist/`):**
   - Supabase JS istemcisini CDN yerine `dist/vendor/` altına kopyalayarak ekle, çevrimdışı PWA ile uyumlu olsun. Service worker önbelleğine de ekle.
   - Proje URL'si ve publishable anahtarı istemcide kalabilir. Bunlar gizli değil, koruma RLS ile sağlanıyor. `service_role` ya da secret anahtarı asla istemciye ve repoya girmemeli.
   - Arayüze şunlar eklenecek:
     - "Google ile giriş" düğmesi ve çıkış;
     - ilk girişte takma ad seçimi;
     - oyun seçme ekranında her mod için ilk 10 sıralaması;
     - 81/81 tamamlanan, süresi açık ve hiç kapatılmamış oyunlarda sonuç ekranından `submit_score` çağrısı;
     - misafir iyi bir derece yaparsa "Sıralamaya girmek için hesap aç" daveti.
   - Erken bitirilen ya da süresiz (`seconds: null`) oyunlar sunucuya gönderilmez.
   - Playwright testleri: Supabase çağrılarını `page.route` ile taklit et, testler gerçek projeye bağlanmasın.
5. **Gizlilik metni:** E-posta ve Google hesabı bilgisi işleneceği için kısa bir KVKK aydınlatma metni ekle. Kullanıcıya taslak olarak sun.
6. **Bitince:** `npm test`, `Chat.md`'ye kararları ekle, kullanıcıdan onay alarak `main`'e aktar.

## Dikkat

- Sunucu kontrolleri bariz hileleri durdurur, ama tarayıcıdaki oyun tamamen güvenilir sayılamaz. Kullanıcıya bu açıkça söylendi.
