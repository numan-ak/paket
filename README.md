# Paket · güvenlik duvarından kaç

**[▶ Tarayıcıda oyna: numanak.com/paket](https://numanak.com/paket/)** · telefona uygulama olarak kurulur, çevrimdışı çalışır.

Bir veri paketisin. Kırmızı tarayıcılara değmeden anahtarları topla ve çıkışa ulaş. *The World's Hardest Game*'den esinlenen, sıfırdan yazılmış bir tarayıcı oyunu.

> A browser game: you are a data packet slipping past firewall scanners. 40 levels, each proven solvable by a built-in solver, a daily level, ghost races, online rooms for up to four players and a level editor that shares levels as links. Installs on a phone and works offline.

![Ana menü](docs/menu.jpg)

## Neler var

- **40 bölüm, 8 perde.** DMZ'den sıfır noktasına; zorluk her bölümde artar, son perde neredeyse imkânsız. Kapılar, yanıp sönen ve dönen lazerler, ışınlanma pedleri, sırayla toplanan şifre anahtarları ve karanlıkta radarla oynanan bölümler var.
- **Yarış.** Bir bölümü bitirince **meydan okuma linki** gönderirsin: arkadaşın aynı bölümü senin koşunu turuncu bir hayalet olarak yanında görerek oynar. Kayıt açılmadan önce doğrulanır (paketin hızını aşan adım, duvar ya da tarayıcı içinden geçiş, atlanan anahtar varsa kabul edilmez). Sonuçlar paylaşılabilir kart olarak çıkar.
- **Online yarış.** En fazla dört kişilik odalar: oda listesi, hızlı maç, kodla ya da linkle katılma. Maçlar 1, 3 ya da 5 tur; turlar sıralamaya göre puan verir (8/5/3/1), kimse yetişemeyecekse maç erken biter, eşitlikte uzatma turu oynanır. Sıradaki bölüm oylanabilir, oda sohbeti ve emojiler var, oda sahibi ayrılırsa oda sıradaki oyuncuya geçer. Oyun sunucusu yok: odalar herkese açık ücretsiz MQTT sunucuları üzerinden (WebSocket, HiveMQ, yedek olarak EMQX) haberleşir; hakemlik oda sahibinin tarayıcısında. Bu sunuculara bağlı olduğu için deneysel sayılır. Takma ad dışında kişisel bir bilgi gönderilmez.
- **İpucu hakları.** Bir hakla başlarsın, her üç bölümde bir hak daha kazanırsın. İpucu, çözücünün bulduğu yolu tarayıcılarla aynı anda koşan bir hayalet olarak gösterir; o bölüm en fazla 2 yıldız verir. Üst üste ölen oyuncuya rahat mod ve ipucu teklif edilir.
- **Günün paketi.** Her gün tarihten üretilen yeni bir bölüm gelir ve herkes aynı bölümü oynar. Seri sayacı ve paylaşılabilir sonuç da var.
- **Atölye.** Kendi bölümünü çizersin: duvar, kontrol noktası, sıralı anahtar, tarayıcı, yörünge, çark, lazer, dönen lazer, kapı, ışınlanma pedi ve karanlık mod. Çözücü geçilebildiğini kanıtlayınca bir link alırsın ve bölüm linkin içinde taşınır.
- **12 rozet**, yıldızlar, toplam ölüm sayacı ve rahat mod.
- Gerçek ses kayıtları, katmanlı müzik ve titreşim. Mobilde ekranın herhangi bir yerinden sürükleyerek oynanır.

![Oyun](docs/oyun.jpg)

## Nasıl çalışıyor

**Her bölüm kanıtlıdır.** `solver.js`, çeyrek kare ızgarada (x, y, zaman adımı, toplanan anahtarlar) durumlarını gezen bir BFS'tir. Oyuncunun hitbox'ından biraz büyük bir kutuyla oynar. Çözücü çıkışa ulaşamazsa bölüm oyuna girmez. Her bölümün "par" süresi de çözücünün en hızlı yoludur.

**Zorluk ölçülüdür.** Aynı modülde bir insan modeli de var. En iyi hamleyi seçer, ama %15 olasılıkla tereddüt eder ya da fazla kayar. Her bölüm bu modelle yüzlerce kez oynatıldı. Bölümler beklenen ölüm sayısına göre sıralandı; sıra ortadan başlayıp neredeyse imkânsıza çıkar.

**Günün paketi** tarihten tohumlanan bir üreticiden gelir. Bir adayın kabul edilmesi için üç koşul var:
- normal kutuyla çözülebilmeli,
- çok büyük bir kutuyla çözülememeli (fazla kolay olmasın),
- insan modelinde 0,6–6 arası ölüm vermeli.

İlk 90 günün sonucu önceden hesaplanıp tabloya yazıldı. Sonraki günler oyuncunun tarayıcısında üretilir.

**Atölye linkleri sunucusuz çalışır.** Harita run-length ile sıkıştırılır, tehlikeler kısa bir metne çevrilir ve hepsi `#e=` ile URL'ye yazılır. Linki açan herkesin tarayıcısında çözücü bölümü yeniden kanıtlar.

![Atölye](docs/atolye.jpg)

## Kontroller

| | |
|---|---|
| Hareket | ok tuşları / WASD, gamepad, mobilde ekranda sürükle |
| Yeniden başla | R |
| Duraklat | Esc / P |
| Tam ekran | sağ üstteki ⛶; telefonda yatay moda kilitler |

iPhone'da Safari tam ekrana izin vermez. Bunun yerine **Paylaş → Ana Ekrana Ekle** ile kurarsan Paket adres çubuğu olmadan, yatay açılır.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | oyun sayfası |
| `game.js` | oyunun tamamı tek dosyada (`src/`'den derlenir) |
| `src/` | kaynak: `core.js` kurallar, `levels.js` + `newlevels.js` bölümler, `solver.js` çözücü ve insan modeli, `daily.js` günlük üretici, `audio.js` ses, `ui.js` arayüz ve atölye |
| `assets/` | ses kayıtları |
| `sw.js`, `manifest.webmanifest` | çevrimdışı çalışma ve telefona kurulum |

Oynamak için derleme gerekmez; klasörü herhangi bir statik sunucuyla aç (`python3 -m http.server`). Kaynağı değiştirdiysen `cd src && node build.js && mv game.js ..` ile yeniden derle; derleme her bölümü çözücüden geçirir ve çözülemeyen bölüm varsa durur.

## Yazar

**Numan AK** · [numanak.com](https://numanak.com) · [GitHub](https://github.com/numan-ak) · [LinkedIn](https://www.linkedin.com/in/numan-ak) · [hello@numanak.com](mailto:hello@numanak.com)

## Lisans

Kod [MIT](LICENSE). Ses kayıtları [Kenney](https://kenney.nl) paketlerinden alındı ve CC0'dır; ayrıntı [ASSETS.md](ASSETS.md).
