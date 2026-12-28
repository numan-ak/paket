# Paket · App Store ve Google Play rehberi

Bu klasör, web oyununu telefona gömen mobil uygulamadır (Capacitor 8). Oyun uygulamanın içindedir. İnternet olmadan oynanır, online yarış için internet gerekir.

- **Paket kimliği (iki mağazada aynı):** `com.numanak.paket`
- **Sürüm:** 1.0 (build 1)

---

## 1. Mac'te bir kez kurulum

1. [nodejs.org](https://nodejs.org) adresinden **Node 22 LTS** kur.
2. **Xcode**'u App Store'dan kur, bir kez aç ve lisansı kabul et.
3. Android için [Android Studio](https://developer.android.com/studio)'yu kur ve bir kez aç (SDK kurulsun).
4. Terminalde şunları çalıştır:
   ```bash
   git clone https://github.com/numan-ak/paket.git
   cd paket/app
   ./setup-mac.sh
   ```
   Betik şunları yapar:
   - iOS ve Android projelerini oluşturur.
   - İkonları ve açılış ekranını üretir.
   - Game Center'ı bağlar.
   - Ekranı yataya kilitler, tam ekranı açar.

Oyunu sonra güncellediğinde yalnızca `npm run sync` çalıştırman yeterli.

## 2. iPhone'da dene

1. `npx cap open ios`
2. Xcode'da sol üstten **App** projesini seç, sonra **Signing & Capabilities** sekmesine geç.
3. **Team** olarak kendi Apple Developer hesabını seç.
4. iPhone'u kabloyla bağla, üstten onu seç ve ▶ ile çalıştır. İlk seferde iPhone'da **Ayarlar → Genel → VPN ve Cihaz Yönetimi** altından geliştiriciye güven.
5. Kontrol listesi:
   - Ses çalıyor mu?
   - Ölünce titreşiyor mu?
   - Game Center girişi çıkıyor mu?
   - Online yarış bağlanıyor mu?
   - Paylaş düğmesi telefonun paylaşma ekranını açıyor mu?

## 3. App Store Connect

### Uygulamayı oluştur
**Apps → + → New App**
- Platform: iOS
- Name: aşağıdaki "Ad"
- Primary language: Turkish
- Bundle ID: `com.numanak.paket`
- SKU: `paket-ios-1`

### Game Center
1. Uygulamanın **Features (Özellikler) → Game Center** bölümünü aç.
2. **Leaderboard** oluştur:
   - Classic türünde, ID: `paket_stars`
   - Score format: Integer, sıralama: High to Low
   - Ad: "Yıldızlar / Stars"
   - Görsel: `store/gamecenter/paket_stars.png`
3. **Achievements** ekle. Her birinin görseli `store/gamecenter/<ID>.png` dosyasıdır. Bir rozet en baştan gizli olsun istersen "Hidden: Yes" seçebilirsin.

| ID | Puan | TR ad | TR açıklama | EN ad | EN açıklama |
|---|---|---|---|---|---|
| paket_ilk | 5 | İlk düşüş | Bir tarayıcıya yakalan. | First fall | Get caught by a scanner. |
| paket_dmz | 20 | DMZ aşıldı | Perde 1'i bitir. | Past the DMZ | Finish act 1. |
| paket_root | 150 | root@firewall | Son bölümü geç. | root@firewall | Clear the final level. |
| paket_temiz | 80 | Temiz perde | Bir perdenin beş bölümünü de ölmeden geç. | Clean act | Clear all five levels of an act without dying. |
| paket_karanlik | 80 | Gece görüşü | Blackout'u ölmeden geç. | Night vision | Clear Blackout without dying. |
| paket_par | 60 | Çözücüden hızlı | Bir bölümü çözücünün süresinde ya da altında bitir. | Faster than the solver | Match or beat the solver's time on a level. |
| paket_kil | 40 | Kıl payı | Toplam 50 kıl payı kaçış. | By a hair | 50 near misses in total. |
| paket_yuz | 20 | Yüz kere düş | Toplam 100 ölüm. | A hundred falls | 100 deaths in total. |
| paket_bes | 60 | Pes etmeyen | Toplam 500 ölüm. | Never quits | 500 deaths in total. |
| paket_yildiz | 200 | Kusursuz | Bütün yıldızları topla. | Flawless | Collect every star. |
| paket_gunluk | 25 | Günaydın | Bir günün paketini geç. | Good morning | Clear a daily packet. |
| paket_seri | 60 | Üç gün üst üste | Günün paketini 3 gün art arda geç. | Three in a row | Clear the daily packet 3 days running. |

Toplam puan 800. Apple'ın sınırı 1000.

### Uygulama bilgileri

| Alan | Türkçe | English (U.K. ya da U.S. yerelleştirmesi ekle) |
|---|---|---|
| Ad (30) | Paket: Güvenlik Duvarı | Paket: Escape the Firewall |
| Alt başlık (30) | Zor ama adil bir kaçış oyunu | A hard but fair escape game |
| Kategori | Games → Action, ikincil: Games → Puzzle | |
| Fiyat | Ücretsiz | |
| Gizlilik politikası | https://numan-ak.github.io/paket/gizlilik.html | https://numan-ak.github.io/paket/gizlilik.html#en |
| Destek URL'si | https://numan-ak.github.io/paket/kurallar.html | aynı |
| Pazarlama URL'si | https://numan-ak.github.io/paket/ | aynı |
| Telif | © 2026 Numan AK | |

**Anahtar kelimeler (100 karakter, virgülle, boşluksuz)**
- TR: `zor oyun,refleks,bulmaca,labirent,kaçış,beceri,çevrimdışı,bölüm editörü,yarış,günlük`
- EN: `hardest game,reflex,puzzle,maze,dodge,skill,offline,level editor,race,daily challenge`

**Tanıtım metni (170)**
- TR: Her bölüm bir çözücüyle kanıtlandı: geçilemeyen bölüm yok, sadece daha iyi bir rota var. Günün paketi her gün yeni.
- EN: Every level is proven beatable by a solver: nothing is impossible, there is only a better route. A new daily packet every day.

**Açıklama (TR)**
```
Sen bir veri paketisin. Güvenlik duvarının tarayıcılarına yakalanmadan bütün anahtarları topla ve çıkışa ulaş.

Paket, "dünyanın en zor oyunu" tarzında, kısa ve keskin bölümlerden oluşan bir refleks ve rota oyunu. Zor, ama hiçbir zaman haksız değil: 40 bölümün her biri, senden daha büyük bir kutuyla oynayan bir çözücü tarafından geçilerek kanıtlandı.

• 8 perde, 40 bölüm: dönen lazerler, yörüngeler, kapılar, ışınlanma pedleri, karanlık bölümler
• Yıldızlar, rekor süreler ve çözücünün süresini geçme hedefi
• Günün paketi: herkes her gün aynı yeni bölümü oynar
• Atölye: kendi bölümünü çiz, çözücü geçilebilir olduğunu kanıtlasın, linkle paylaş
• Meydan okuma: rekorunu bir arkadaşına gönder, senin hayaletine karşı oynasın
• Online yarış: 2 ila 4 kişilik odalarda turlu maçlar, puan tablosu ve ani ölüm
• Rahat mod, ipuçları ve "zorlandın mı?" yardımı
• Game Center liderlik tablosu ve 12 başarım
• Reklam yok, hesap yok, uygulama içi satın alma yok. İnternetsiz oynanır.

Online yarışta sohbet filtrelenir. Rahatsız eden oyuncuyu engelleyebilir ya da bildirebilirsin, sohbeti tamamen de kapatabilirsin.
```

**Description (EN)**
```
You are a data packet. Grab every key without touching the firewall's red scanners, then reach the exit.

Paket is a reflex-and-route game in the spirit of "the world's hardest game": short, sharp levels that are hard but never unfair. Every one of its 40 levels was proven beatable by a solver that plays with a bigger hitbox than yours.

• 8 acts, 40 levels: spinning lasers, orbits, doors, teleport pads, levels in the dark
• Stars, record times and the solver's time to beat
• Daily packet: everyone plays the same new level each day
• Workshop: draw your own level, let the solver prove it can be beaten, share it as a link
• Challenges: send your record to a friend and they race your ghost
• Online racing: 2 to 4 players per room, multi-round matches with points and sudden death
• Relaxed mode, hints and a "stuck?" helper
• Game Center leaderboard and 12 achievements
• No ads, no accounts, no in-app purchases. Plays offline.

Online chat is filtered. You can block or report any player, or switch chat off completely.
```

### App Privacy (Gizlilik etiketleri)
"Do you or your third-party partners collect data from this app?" sorusuna **Yes** de ve yalnızca şunları işaretle:
- **User Content → Other User Content.** Sohbet mesajları ve takma ad. Amaç: App Functionality. Linked to user: No. Tracking: No.
- **Identifiers → Device ID.** Oyunun ürettiği rastgele kimlik. Amaç: App Functionality. Linked: No. Tracking: No.

Diğer hiçbir türü işaretleme: konum, iletişim bilgisi, satın alma, analiz yok.

### Yaş derecelendirmesi
Soruları dürüst cevapla:
- Şiddet: "Infrequent/Mild Cartoon or Fantasy Violence". Kırmızı tarayıcıya değince paket dağılıyor, kan yok.
- **User-Generated Content: Yes**
- **Messaging and Chat: Yes**
- Diğerleri: None/No.

Apple yaşı bu cevaplara göre kendisi belirler.

### İnceleme notu (App Review Information → Notes)
```
Paket is a single-player skill game with an optional online race mode. No login is needed.

Native features: Game Center leaderboard (paket_stars) and 12 achievements, haptic feedback on deaths/wins/achievements, the iOS share sheet for results and challenge links, full offline play (all game files are bundled in the app).

User-generated content (online race chat, nicknames, room names) complies with guideline 1.2:
- Players must accept the house rules / terms (zero tolerance for objectionable content) before entering online racing: https://numan-ak.github.io/paket/kurallar.html#en
- Offensive words are filtered on every device.
- Any player can be blocked (⋯ next to the player → Block) and reported (⋯ → Report). Reporting also blocks them.
- Reports are reviewed within 24 hours; offending devices are added to a ban list the app downloads, which stops them from creating or joining rooms and hides their messages.
- Chat can be turned off in Settings.
- Contact: numanak42@gmail.com

To try online racing alone: Race → Create → Open room. A second device can join with the 6-character room code.
```
Demo hesabı gerekmez ("Sign-in required" kutusunu boş bırak).

### Ekran görüntüleri
Ekran görüntüleri depoda değil, sana ayrıca gönderdiğim **Paket-magaza-gorselleri.zip** dosyasında (aynı klasör yapısıyla):
- iPhone 6.9": `iphone-tr-*.jpg`, `iphone-en-*.jpg` (2868×1320)
- iPad 13": `ipad-*.jpg` (2752×2064)

Her dil için 6 görüntü var, sırasıyla yükle.

### Yayın
1. Xcode'da üstten hedef olarak **Any iOS Device (arm64)** seç.
2. **Product → Archive**, ardından **Distribute App → App Store Connect → Upload**.
3. Yükleme App Store Connect'te birkaç dakika sonra görünür.
4. Önce **TestFlight**'ta kendi iPhone'unda dene, sonra sürümü seçip **Submit for Review** de.

---

## 4. Google Play Console

### Uygulamayı oluştur
- Ad: Paket: Güvenlik Duvarı
- Varsayılan dil: Türkçe
- Uygulama mı oyun mu: **Oyun**
- Ücretsiz

### Mağaza girişi
| Alan | Türkçe | English |
|---|---|---|
| Ad (30) | Paket: Güvenlik Duvarı | Paket: Escape the Firewall |
| Kısa açıklama (80) | Tarayıcılara yakalanmadan kaç. 40 zor ama adil bölüm, günlük bölüm, yarış. | Dodge the scanners. 40 hard but fair levels, a daily level and online races. |
| Tam açıklama | App Store açıklamasıyla aynı. "Game Center" satırını "Rozetler ve başarımlar" yap. | Same as the App Store text. Change the "Game Center" line to "Badges and achievements". |
| Kategori | Oyun → Aksiyon | |
| Etiketler | Arcade, Beceri, Bulmaca, Tek oyunculu, Çok oyunculu | |
| E-posta | numanak42@gmail.com | |
| Web sitesi | https://numan-ak.github.io/paket/ | |
| Gizlilik politikası | https://numan-ak.github.io/paket/gizlilik.html | |

**Görseller:**
- Uygulama ikonu: `store/play-icon-512.png` (512×512)
- Öne çıkan görsel: `store/play-feature-1024x500-tr.png` (İngilizce giriş için `-en`)
- Telefon ekran görüntüleri: `screens/android-*.jpg` (zip içinde) (1920×1080)
- Tablet ekran görüntüleri: aynı `android-*` ya da `ipad-*` görselleri

### Uygulama içeriği
- **Hedef kitle:** 13–15, 16–17, 18+. 13 yaş altını seçme; seçersen Aileler politikası devreye girer.
- **Reklam:** İçermiyor.
- **İçerik derecelendirmesi (IARC):** Kategori Oyun.
  - Şiddet: hafif, fantastik, kan yok.
  - "Kullanıcılar etkileşim kurabiliyor / içerik paylaşabiliyor mu?": Evet (sohbet).
  - Diğerleri: Hayır.
- **Veri güvenliği:**
  - Veri toplanıyor mu: Evet.
  - Aktarım sırasında şifreleniyor mu: Evet (WSS).
  - Kullanıcı silme isteği: Sunucuda veri saklanmadığı için cihazdan silinir. "Kullanıcılar verilerinin silinmesini isteyebilir" kısmına e-posta adresini yaz.
  - İşaretlenecek türler:
    - **Mesajlar → Diğer uygulama içi mesajlar:** toplanıyor, geçici işleniyor (ephemeral), isteğe bağlı, amaç Uygulama işlevselliği.
    - **Cihaz veya diğer kimlikler:** toplanıyor, geçici, amaç Uygulama işlevselliği.
    - Paylaşılan veri: Yok. Aktarma sunucuları hizmet sağlayıcıdır.
- **Erişim talimatı:** Giriş gerekmez.
- **Haber uygulaması mı:** Hayır.
- **Hükümet uygulaması mı:** Hayır.
- **Finansal özellikler:** Yok.
- **Sağlık:** Yok.

### Kapalı test (yeni kişisel hesaplar için zorunlu)
1. **Test → Kapalı test → Yeni kanal** oluştur.
2. Testçilerin e-postalarını bir liste olarak ekle.
3. AAB dosyasını yükle (aşağıya bak) ve sürümü yayınla.
4. **Katılım linkini** testçilere gönder. Linke tıklayıp "Test kullanıcısı ol"a basmaları, sonra uygulamayı Play'den indirmeleri gerekir.
5. 12 veya daha fazla testçi **14 gün kesintisiz** kayıtlı kalmalı. Testçilerin uygulamayı gerçekten açıp oynaması ve geri bildirim göndermesi başvuruda işine yarar.
6. 14 gün dolunca **Üretim erişimi için başvur** formunu doldur. Formda neyi test ettiğini, ne düzelttiğini ve uygulamanın neden hazır olduğunu anlat.

### AAB oluşturma
1. `npx cap open android` ile Android Studio'yu aç.
2. **Build → Generate Signed App Bundle or APK → Android App Bundle** seç.
3. **Create new…** ile anahtar dosyası (`paket-upload.jks`) oluştur. Bu dosyayı ve şifresini **mutlaka yedekle**; kaybedersen güncelleme yükleyemezsin.
4. **release** seç. Çıktı: `android/app/release/app-release.aab`
5. Play Console'da **Play App Signing**'i kabul et ve dosyayı yükle.

Sonraki sürümlerde `android/app/build.gradle` içinde `versionCode`'u 1 artır ve `versionName`'i değiştir. iOS'ta Xcode → General → Version ve Build alanlarını güncelle.

---

## 5. Bildirimler ve engel listesi

Bir oyuncu 🚩 ile bildirilince `numanak42@gmail.com` adresine e-posta gelir. E-postada oyuncunun cihaz kimliği (12 harf) bulunur.

Kuralı çiğnediyse kimliği `ban.json` dosyasındaki `ids` listesine ekle ve gönder:
```json
{"ids":["abcd2345efgh"]}
```
Oyunlar listeyi en geç 10 dakikada bir yeniden okur. Engellenen cihaz oda kuramaz ve odalara katılamaz, mesajları da kimseye görünmez.

Apple, bildirimlerin **24 saat içinde** işlenmesini bekliyor.
