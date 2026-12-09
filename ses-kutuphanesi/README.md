# Ses Kütüphanesi

ElevenLabs Sound Effects ile ürettiğimiz bütün efekt sesleri burada durur. Yeni bir videoda önce buraya bakılır; uygun ses varsa yeniden üretilmez, kredi harcanmaz.

## Kurallar

- **Önce buradan kullan.** Her video için en fazla 1–2 yeni ses üretilir; müzik az kullanılır, yeni müzik üretilmez (Abdullah, 7 Aralık 2026).

- **Abdullah'ın seçtikleri kalır**: bir sesin varyantlarını dinleyip birini seçerse, diğerleri kütüphaneden çıkarılır (`_to_delete/` klasörüne taşınır, oradan elle silinir).

- **Her yeni ses buraya eklenir** ve bu dosyaya bir satır yazılır: dosya adı, ne olduğu, süre, prompt, nerede kullanıldı.
- **Dosya adı Türkçe ve açıklayıcı**: `<ne-oldugu>-<varyant>.wav`. Klasör türü söyler (yildirim, elektrik, kalp...).
- **Kısa üret**: çoğu efekt için 1,5 ile 3 saniye yeter. Uzun gereken (yağmur, vızıltı) kısa üretilip motorda döngüye alınır (`loop: true`). ElevenLabs'te süre ayarı: saat simgesi. 2,2 sn = 28 kredi, 6,9 sn = 92 kredi.
- **Videoda kullanım**: story.js içinde `cue(t, 'file', { file: 'klasor/dosya.wav', gain, offset, dur, loop, fade, fadein })`. `offset` sesin başından keser, `dur` keser ve sonuna fade koyar, `loop` kısa sesi tekrarlayıp uzatır. Miksleyen: `engine/audio/mix.py`.
- ElevenLabs her prompt için 4 varyant verir. Hepsini indirip saklıyoruz; "Seçilen" sütunu videoda kullanılanı gösterir.

## Katalog

### Yıldırım (`yildirim/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| yakin-yildirim-catirti-gokgurultusu-1.wav | Çok yakına düşen yıldırım: ani elektrik çatırtısı, ardından derin, yuvarlanan gök gürültüsü, arkada yağmur. Patlama 0,5 sn'de başlıyor. | 6,9 sn | |
| yakin-yildirim-catirti-gokgurultusu-2.wav | Aynı. Çatırtı en hızlı gelen varyant (0,15 sn), kısa ve keskin açılış. | 6,9 sn | E16 açılış (yıldırım ağaca) |
| yakin-yildirim-catirti-gokgurultusu-3.wav | Aynı. En güçlü patlama (0,35 sn'de başlar), uzun gürleme. | 6,9 sn | E16 yıldırım adama çarpıyor |
| yakin-yildirim-catirti-gokgurultusu-4.wav | Aynı. Patlama 0,25 sn'de, gürleme 1 sn boyunca dolu. | 6,9 sn | E16 "Lightning hits harder" |

Prompt: *Very close lightning strike: an instant sharp electric crack and sizzle, then a deep powerful thunder boom that rolls and rumbles away, rain in the background, no music*

### Elektrik (`elektrik/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| elektrik-carpmasi-vizilti-kivilcim-1.wav | Elektrik çarpması: 60 Hz uğultu, çatırdayan kıvılcımlar. Düz, sonu sessizleşiyor. | 6,9 sn | |
| elektrik-carpmasi-vizilti-kivilcim-2.wav | Aynı, sona doğru biraz yükseliyor. | 6,9 sn | |
| elektrik-carpmasi-vizilti-kivilcim-3.wav | Aynı, ortasında (3,5-5 sn) güçlü kıvılcım patlamaları var. | 6,9 sn | E16 akım derinin üstünden akıyor (3,4 sn'den itibaren) |
| elektrik-carpmasi-vizilti-kivilcim-4.wav | Aynı, baştan sona en düz ve sabit vızıltı. Döngüye en uygun. | 6,9 sn | E16 el kabloya yapışık kalıyor (döngü) |

Prompt: *Continuous electric shock buzz: a loud 60 Hz electrical hum with crackling sparks and sizzling little arcs, cartoon electrocution, steady, no music, no voice*

### Kalp (`kalp/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| kalp-atisi-sakin-75bpm-2.wav | Yakından, net "küt-küt" kalp atışı, dakikada yaklaşık 75, çok düzenli. | 6,9 sn | E16 kalp ritmi bölümü |
| kalp-atisi-sakin-75bpm-3.wav | Aynı, biraz daha seyrek ve boğuk. | 6,9 sn | |
| kalp-atisi-sakin-75bpm-4.wav | Aynı, 0,6 sn sessiz başlıyor, düzensiz aralıklar. | 6,9 sn | |
| gergin-yavas-kalp-atisi-sinematik-1.mp3, -2.wav, -3.wav, -4.wav | Yavaş, derin, boğuk, gerilim filmi kalp atışı. | 6,9 sn | Uzay mikro dizisi (Kasım 2026) |

Prompt (75bpm): *Close human heartbeat, clear lub-dub thumps at about 75 beats per minute, warm and deep, steady, no music, no other sounds*
Prompt (gergin): *Slow deep tense heartbeat, low and muffled, cinematic suspense, steady, no music*
Not: 1 numaralı 75bpm varyantı indirilmedi.

### Yağmur (`yagmur/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| saganak-yagmur-cim-cati-1.wav | Çime ve çatıya düşen sağanak yaz yağmuru, düz ve sakin, gök gürültüsüz. Döngüye uygun. | 6,9 sn | |
| saganak-yagmur-cim-cati-2.wav | Aynı, biraz daha seyrek damlalar. | 6,9 sn | |
| saganak-yagmur-cim-cati-3.wav | Aynı. | 6,9 sn | |
| saganak-yagmur-cim-cati-4.wav | Aynı, en dolgun ve yüksek olanı. | 6,9 sn | E16 bahçe sahneleri (döngü) |

Prompt: *Steady heavy summer rain falling on a lawn and a house roof, gentle and even, loopable ambience, no thunder, no music*
Not: Yağmur sesleri çok kısık üretiliyor; kullanırken `gain: 2` civarı gerekir.

### Sigorta (`sigorta/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| sigorta-atmasi-klak-1.wav | Ev sigortası atıyor: tek, sert mekanik "klak", ardından uğultu kesilip sessizlik. | 2,2 sn | |
| sigorta-atmasi-klak-2.wav | Aynı, biraz daha dolgun klak. | 2,2 sn | E16 son: sigorta atar, adam kurtulur |
| sigorta-atmasi-klak-3.wav | Aynı, daha yumuşak. | 2,2 sn | |
| sigorta-atmasi-klak-4.wav | Aynı, en kısa ve kuru. | 2,2 sn | |

Prompt: *A household circuit breaker tripping: one sharp mechanical clack, then an electrical hum cuts off instantly into silence, no music*

### Ofis (`ofis/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| konfeti-patlamasi-alkis-tezahurat-1..3.wav | Ofis partisi sürprizi: konfeti patlatıcısı "pat", ardından küçük bir grup iş arkadaşının alkışı ve tezahüratı. 1-3 daha yumuşak açılıyor. | 2,2 sn | |
| konfeti-patlamasi-alkis-tezahurat-4.wav | Aynı, en güçlü konfeti patlaması. | 2,2 sn | E07 açılış (pankart ve konfeti) |

Prompt: *Office party surprise: a confetti popper bang, then a small group of coworkers cheering and clapping, happy, no music*

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| kalem-patlama-murekkep-1.wav | Gömlek cebinde patlayan tükenmez kalem: kısa plastik "pop" (0,15 sn), ardından ıslak mürekkep şapırtısı. | 2,2 sn | E15 açılış (offset .1) |
| kalem-patlama-murekkep-2.wav | Aynı, daha yumuşak; 1,5 sn'de ikinci bir şapırtı var. | 2,2 sn | |

Prompt: *A cartoon ballpoint pen bursting in a shirt pocket: a short sharp plastic pop followed by a wet ink splat, close up, no music* (E15, 8 Aralık 2026)

### Para (`para/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| yazar-kasa-ka-ching-1.wav | Klasik yazar kasa "ka-ching": parlak zil, açılan çekmece, şıngırdayan bozukluklar. En güçlüsü. | 2,2 sn | E07 "$50" ve "wages" ($$$ kavanozu) |
| yazar-kasa-ka-ching-2..4.wav | Aynı, daha yumuşak ya da iki vuruşlu varyantlar. | 2,2 sn | |

Prompt: *Classic cash register ka-ching: a bright bell ding and the drawer sliding open with a few coins jingling, cheerful, no music*

### Komik (`komik/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| balon-gicirti-patlama-1..4.wav | Parti balonları: lastik balon gıcırtıları ve zıplayan "pop"lar, çizgi film tarzı. 2 ve 4 hemen başlıyor. | 2,2 sn | 2: E07 parti masası dolarken |
| sonen-balon-hava-inmesi-1..4.wav | Tek, üzgün bir balonun uzun gıcırtılı hava inmesi; komik hayal kırıklığı. 3 en güçlüsü ve hemen başlıyor. | 2,2 sn | 3: E07 masada tek sönük balon |
| guve-kanat-pirpir-zarf-1..4.wav | Boş bir kâğıt zarftan çıkan güve: yumuşak kâğıt kanat pırpırı ve kâğıt hışırtısı. Çok kısık üretiliyor, `gain: 3` civarı gerekir; 4 en duyulur olanı (1. saniyeden sonra). | 2,2 sn | 4: E07 boş zarf |

Prompt (balon): *Party balloons: three quick rubbery balloon squeaks and bouncy pops as balloons appear, playful cartoon style, no music*
Prompt (sönen balon): *A single sad balloon slowly deflating with a long sagging squeaky whine, comedic disappointment, no music*
Prompt (güve): *A small moth fluttering out of an empty paper envelope: soft papery wing flaps and a light paper rustle, quiet and comedic, no music*

### Mutfak (`mutfak/`) (E17 için, 4 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| kaynayan-tencere-fokurtu-3.wav | Kamp ocağında fokur fokur kaynayan çelik tencere, yakından. En düz, döngüye uygun. | 2,2 sn | E17 sahil ve zirve (döngü) |
| kaynayan-tencere-fokurtu-4.wav | Aynı, ortada daha coşkulu fokurtu. | 2,2 sn | E17 "Heat it more" (ocak açılınca üstüne eklenir) |
| duduklu-tencere-agirlik-tiss-1.wav | Tam basınçta düdüklü tencere: kapaktaki ağırlık sallanır, ritmik "çuf çuf" buhar tıslaması. Başında kısa vuruş. | 2,2 sn | |
| duduklu-tencere-agirlik-tiss-2.wav | Aynı, baştan sona en düz. Döngüye en uygun. | 2,2 sn | E17 "Back home" (döngü) |
| duduklu-tencere-kapak-kilit-klik-1.wav | Düdüklü tencere kapağı çevrilip kilitlenir: kısa sürtünme, 1,3 sn'de sağlam metal "klik". | 2,2 sn | E17 "Lock the lid" (offset .95) |
| duduklu-tencere-kapak-kilit-klik-2.wav | Aynı, klik biraz daha sert. | 2,2 sn | |

### Doğa (`doga/`) (E17 için, 4 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| sahil-dalga-marti-1.wav | Güneşli sahil yürüyüş yolu: hafif dalgalar, uzakta birkaç martı, esinti. İnsan sesi yok. | 2,2 sn | E17 sahil (döngü) |
| sahil-dalga-marti-2.wav | Aynı, biraz daha sakin. | 2,2 sn | |
| dag-zirvesi-ruzgar-ugultusu-1.wav | Karlı zirve sırtında uğuldayan soğuk rüzgâr, savrulan ince kar. Ortası dolgun. | 2,2 sn | E17 zirve (döngü) |
| dag-zirvesi-ruzgar-ugultusu-2.wav | Aynı, ortada daha sert bir sağanak. | 2,2 sn | |

### Ev (`ev/`) (E12 için, 7 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| tisort-sallama-hisirti-1.wav | Pamuk tişört havada hızla savruluyor, kumaş "fırt fırt" hışırtıları. 0,25 sn sessiz başlar. | 2,2 sn | E12 açılış ve TV testi (döngü, offset .25) |
| tisort-sallama-hisirti-2.wav | Aynı, 0,6 sn sessiz başlar, daha kısa. | 2,2 sn | |
| kapi-acilma-gicirti-1.wav | Ahşap ev kapısı kısa yumuşak gıcırtıyla açılır, mandal tık eder. | 2,2 sn | E12 partner girer / çıkar |
| kapi-acilma-gicirti-2.wav | Aynı, gıcırtı daha uzun. | 2,2 sn | |
| saat-hizli-tiktak-1.wav | Duvar saati tik-takları, seyrek. | 2,2 sn | |
| saat-hizli-tiktak-2.wav | Duvar saati, belirgin tik-taklar. Abdullah beğendi. | 2,2 sn | E12 saat ilerlemeleri (döngü) |

### Köpek (`kopek/`) (E12 için, 7 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| kopek-koklama-1.wav | Küçük köpek havayı hızlı hızlı kokluyor, yakından. | 2,2 sn | |
| kopek-koklama-2.wav | Aynı, 1,4 sn civarında daha güçlü koklamalar. | 2,2 sn | E12 "The smell" (offset .5) |
| kopek-sevinc-havlama-1.wav | Sahibini karşılayan sevinçli küçük köpek: iki heyecanlı "hav", yumuşak bir inleme. Çok yüksek, gain ~0,4. | 2,2 sn | E12 partner gelince, sona doğru tek hav (offset .75) |
| kopek-sevinc-havlama-2.wav | Aynı, daha çok havlama. | 2,2 sn | |

### Doğada (`dogada/`) (E23 için, 7 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| yere-dusme-gumleme-bidon-1.wav | Çizgi film yürüyüşçü toprak patikaya yüzüstü düşer: tek gümleme. | 2,2 sn | |
| yere-dusme-gumleme-bidon-2.wav | Aynı, gümlemenin ardından plastik su bidonları takırdayıp çalkalanır (0–0,6 sn). | 2,2 sn | E23 açılış düşüşü |

### İçecek (`icecek/`) (E23 için, 7 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| su-icme-yudum-ohh-1.wav | Bardaktan büyük yudumlarla su içme, sonra rahatlamış bir "ohh". | 2,2 sn | |
| su-icme-yudum-ohh-2.wav | Aynı; yudum 0,1 sn'de, "ohh" 1,1 sn'de. | 2,2 sn | E23 son sahne (Barbieri içiyor) |

### Uçak (`ucak/`) (E15 için, 8 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| pervaneli-ucak-kabin-ugultusu-1.wav | 1940'lar pervaneli bombardıman uçağı kabini: motor uğultusu, metal tıkırtısı. Daha kısık. | 2,2 sn | |
| pervaneli-ucak-kabin-ugultusu-2.wav | Aynı, daha dolgun ve sabit; döngüye uygun. | 2,2 sn | E15 1944 sahnesi (döngü) |

Prompt: *Inside a 1940s propeller bomber plane cabin: steady deep engine drone and rattling metal hum, constant, no music*

### Hastane (`hastane/`) (E04 için, 8 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| monitor-bip-sabit-1.wav | Tek, temiz hasta monitörü bipi (0–0,4 sn), sonrası sessiz. Saniyede bir cue ile tekrarlanır. | 2,2 sn | E04 ameliyathane |
| monitor-bip-sabit-2.wav | Kesintisiz düz ton (flatline). Ölüm sahnesi gibi durur, dikkat. | 2,2 sn | |

Prompt: *Hospital operating room heart monitor: clean steady electronic beeps about once per second, quiet room, no music*

### Telefon (`telefon/`) (E04 için, 8 Aralık 2026)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| bildirim-yagmuru-1.wav | Telefona aynı anda yağan bildirimler: kısa (0,5 sn) ping patlaması. | 2,2 sn | |
| bildirim-yagmuru-2.wav | Aynı, daha dolgun, ~1 sn sürer. | 2,2 sn | E04 "all the messages come in at once" |

Prompt: *A smartphone flooded with notifications all at once: a rapid burst of many message pings, chimes and buzzes overlapping, then stops, no music*

### Müzik (`muzik/`)

| Dosya | Ne | Süre | Seçilen / nerede |
|---|---|---|---|
| ofis-komedisi-neseli-sinsi-final-36sn.wav | Sözsüz, neşeli ofis komedisi fon müziği: 120 BPM, Do majör, zıplayan piyano, pizzicato yaylılar, ukulele, el çırpma, glockenspiel. Baştan sona aynı groove (model istenen 22. saniyedeki kesilmeyi yapmadı); son 3 saniye yumuşak fade. ElevenLabs Music v2.5, 540 kredi. | 36 sn | E07: 22. saniyeye kadar tam, "But here's the real catch"te plak cızırtısıyla kesilir, sonra aynı parça boğuk (low-pass 700 Hz) ve kısık devam eder |

Prompt: *Instrumental only, no vocals. Upbeat, playful office-comedy background music for a 35-second animated YouTube Short. 120 BPM, C major. Bright bouncy piano chords, pizzicato strings, ukulele strums, light hand claps and a soft punchy kick, with a cheerful glockenspiel melody. It should feel like a fun workplace sitcom: energetic but not busy, leaving space for a narrator's voice. Section 1 (0:00 to 0:22): the full upbeat groove. At 0:22 the music stops suddenly. Section 2 (0:23 to 0:35): sneaky, mischievous tiptoe pizzicato over a low bass pulse, quieter and suspicious, ending on a short comedic button.*

Videoda kullanım: `cue(0, 'score', { name: 'file' })` ve `cue(t, 'musicfile', { file, offset, dur, gain, fadein, fade, lp })`. Müzik anlatım başlayınca otomatik kısılır.

### Uzay (`uzay/`) (Kasım 2026, uzay mikro dizisi için üretilenler)

| Dosya | Ne | Süre |
|---|---|---|
| uzaydan-mesaj-geldi-sinyal-1.mp3, -2.wav, -3.wav, -4.mp3 | Derin uzaydan mesaj geldi: temiz bilimkurgu bildirim sesi, dijital veri cıvıltıları, radyo paraziti. | 6,9 sn |
| uzay-konsolu-acil-bipler-1.mp3 | Uzay gemisi konsolu: hızlı, acil bilgisayar bip'leri, uyarı cıvıltıları, dokunmatik ekran tıkları. | 6,9 sn |
| uzay-gemisi-guc-geri-geliyor-4.wav | Güç sistemleri geri geliyor: yükselen elektrik uğultusu, röle tıkları, titreyerek yanan floresanlar, sonra sakin uğultu. **Abdullah dinledi, en iyisi bu (4 Aralık 2026); diğer varyantlar kütüphaneden çıkarıldı.** | 6,9 sn |
| uzay-gemisine-sert-carpma-1.mp3 | Gövdeye şiddetli darbe: derin patlama, metal ezilmesi, sarsılan kabin, dökülen parçalar. | 6,9 sn |
| uzay-gemisi-hava-kacagi-govde-gicirtisi-1.mp3 | Kapalı kapının ardında acil durum: yüksek basınçlı hava kaçağı, inleyen metal gövde, uzaktan metalik vuruşlar. | 6,9 sn |
| uzay-kapisi-hisirtiyla-aciliyor-1.mp3 | Karanlık koridorun sonunda ağır basınç kapısı uzun bir pnömatik tıslamayla açılıyor, sonra sessizlik. | 6,9 sn |
| uzay-koridoru-bocek-ayaklari-1.wav | Karanlık koridorda tavan panellerinde ve havalandırmada hızla koşan sert böcek ayakları, ürkütücü. | 6,9 sn |

### Sinematik (`sinematik/`)

| Dosya | Ne | Süre |
|---|---|---|
| sinematik-braam-dev-darbe-1.mp3, -2.wav, -3.wav | Fragman "braam" darbesi: dev alçak bakır vuruş, derin bas düşüşü, uzun karanlık yankı. Merak bırakan sonlar için. -2: E07 "But here's the real catch" | 6,9 sn |

## Motorun kendi ürettiği sesler (dosya değil)

`engine/audio/mix.py` içinde sentezlenir, kredi gerektirmez: whoosh (kamera savruluşu), ding, pop, buzz (yanlış cevap), lock (kilit), rise, boom, gasp, cheer, rimshot, trombone, kettle, crickets, shutter, stamp, thunder, zap, rain, heart ve diğerleri. Kayıtlı ses daha gerçekçi duruyorsa (yıldırım, yağmur, kalp gibi) bu kütüphane tercih edilir.


### kedi/
| Dosya | Ne | Süre | Kullanım |
|---|---|---|---|
| kedi-kosusturma-miyav-1.wav | Ahşap zeminde koşan birkaç kedi: pati tıpırtısı, pençe kayması, 1,5 sn civarı iki sevimli miyav. | 2,2 sn | E21 açılış (gain 1,9) |
| kedi-kosusturma-miyav-2.wav | Aynı, miyavlar daha geç ve daha yüksek (1,4 sn). | 2,2 sn | |

### arac/
| Dosya | Ne | Süre | Kullanım |
|---|---|---|---|
| kamyon-geri-vites-bip-ve-sss-1.wav | Geri vites alarmı: iki keskin "bip bip", ardından geniş bantlı "şşş şşş" alarmı. | 2,2 sn | E21 kamyon sahnesi |
| kamyon-geri-vites-bip-ve-sss-2.wav | Aynı, bipler daha uzun. | 2,2 sn | |

## Ses seviyesi kuralı (kalıcı, 4 Aralık 2026)

- Anlatıcının sesi her zaman en önde. Konuşurken müzik + efekt toplamı sesin en az **14 dB altında** kalır.
- Konuşma boşluklarında efektler parlayabilir ama sesin ortalamasını **geçemez** (en fazla aynı seviye).
- Bunu `engine/audio/mix.py` içindeki **BED LIMITER** otomatik yapar; her videoda geçerli. Hikâyede `sfxlevel` ne kadar yüksek yazılsa da bu sınır aşılmaz.
- Bir videoda özel ayar gerekirse: `cue(0, 'bedgap', { speech: 14, gap: 0 })`. Varsayılanı düşürmeyin.
- Tavan sesin O ANKİ seviyesine göre hesaplanır: fısıltıda arka plan da onunla birlikte kısılır. Konuşma, sesin kendi ortalamasına göre algılanır (fısıltı da konuşma sayılır); 0,6 sn altındaki duraklamalar da konuşma sayılır.
- Sürekli zemin sesleri (kaynama, rüzgâr, dalga, tıslama) tek seferlik efektlerden kısık tutulur: döngü sesleri için gain 0,4-0,9.
- Anlatıcının sesi miksten önce seviyelenir (kısık heceler yukarı, yüksekler aşağı, hafif parlaklık). Ses böylece arka plana göre daha net ve öne çıkar.
- Genel ses: YouTube standardı -14 LUFS, tepe -1 dB. mix.py otomatik ölçüp ayarlar.
- Müzik ayrıca kendi tavanına tabi: konuşurken sesin 20 dB altında, boşlukta 8 dB altında. Efektlere yer kalsın diye müzik efektlerden hep daha kısık. Ayar: `bedgap` içinde `music: 20`.
