# Sandalye Meydan Okuması (F04, 2026 sürümü): metin ve kaynaklar

Kaynak hikâye: Y. Perelman, *Physics for Entertainment*, 1. cilt, Bölüm 2, s. 28–30 (*Try to Stand Up!*, Şekil 13–16). Tür: fizik ilkesini anlatan canlandırma; karakterler ve diyalog kurmaca. Dil: İngilizce.

## Olgular

| İddia | Kaynak | Metindeki karar |
|---|---|---|
| Oturup kalkarken vücut ağırlık merkezi küçük bir destek alanı (ayaklar) üzerinde kontrol edilmeli | Omu repository, sit-to-stand koordinasyon çalışması | Kullanıldı ("your weight has to end up over your feet") |
| Kalça sandalyeden ayrıldığı an ağırlık merkezi destek alanının en gerisinde olur | Wake Forest, iki sandalye tipinde kinematik karşılaştırma | Kullanıldı ("While you sit, it's behind them") |
| Kalkışın ilk evresi gövdenin öne eğilmesiyle ivme üretir, bu ivme bütün vücuda aktarılır | Schenkman ve ark. 1990 (PubMed 2217543) | Kullanıldı ("that swing carries your weight into place") |

Perelman'ın anlatımı yalnızca "ağırlık merkezi ayakların üstüne gelmeli" der. Modern araştırmaya göre öne eğilmenin ürettiği ivme de işin parçası; metin ikisini birlikte söylüyor.

## Metin (150 kelime, 40,4 sn, 3,7 kelime/sn)

1. This man isn't tied to his chair, but he can't stand up. *(paradoks kanca)*
2. You see, his friends film him on a phone and set one challenge: no leaning forward, no pulling your feet back, no using your hands. *(kurulum + üç kural)*
3. He winks at the camera. "Am I wasting my gym membership?" *(itiraz: adamın kendisi, Brooklyn aksanı)*
4. Then he squeezes his legs, his face turns red, and nothing happens. He tries again. Still stuck. *(tırmanış)*
5. Here's why. To stand, your weight has to end up over your feet. While you sit, it's behind them. Normally you lean forward without thinking, and that swing carries your weight into place. *(mekanizma)*
6. It's like a phone sliding off a table: it stays put while its weight is over the table, and falls once the weight passes the edge. *(gündelik benzetme)*
7. The man finally leans forward a little, and up he goes. Weak muscles never nailed him to that chair. His weight was in the wrong place. *(son vuruş)*

## Ses

- Anlatıcı: ElevenLabs "Brian - Deep, Resonant and Comforting", Eleven Multilingual v2 (`voice/narrator.mp3`, 49,5 sn).
- Adam: ElevenLabs "Pauly - Brooklyn Wise Guy" (`voice/man.mp3`, 2,3 sn).
- Birleştirme ve zamanlama (Hugging Face erişilemediği için Whisper yerine):

```bash
python tools/hizala.py voice/narrator.mp3 voice/narrator.txt voice/n_words.json
python tools/birlestir.py voice/narrator.mp3 voice/n_words.json voice/man.mp3 camera voice/raw.wav .22
python tools/hizala.py voice/raw.wav voice/script.txt voice/raw_words.json
python tools/bosluk_kes.py voice/raw.wav voice/raw_words.json voice/voice.wav 1.12
python tools/hizala.py voice/voice.wav voice/script.txt voice/words.json
python tools/zarf.py voice/voice.wav voice/env.json
```

## Sahneler ve ışık

| Bölüm | Set | Ana ışık | Karşı ton |
|---|---|---|---|
| Kanca, kurulum, zorlanma | Gece Amerikan kafesi (dama zemin, çini lambri, menü panosu, "OPEN" neonu) | Adamın önünde asılı sıcak sarkıt lamba | Pencereden mavi gece sokağı ("MAIN ST" levhası), pembe neon |
| Açıklama | Aynı kafe, oda kararır | Adamın üstünde sıcak spot | Kararmış mavi oda; ağırlık noktası, ayak bölgesi, ✓/✗ rozetleri |
| Benzetme | Pencere önünde bar tezgâhı | Tezgâhın üstündeki sıcak lamba | Mavi pencere, soğuk dolgu |
| Final | Kafe | Sarkıt lambalar | Pencere |

## Görüntü kuralları (bu videodan itibaren)

Her karede en az bir yüz tam görünür. Ön plandaki nesne kadrajın üçte birini geçmez. Ana ışık karakterlerin arkasında değildir. Yazılar güvenli alanda kalır (x %8–84, y %10–64). Altyazılar büyük ve kalın çerçevelidir. Ortamlar en az iki ışık ruhuna sahiptir. Video bir karakterle biter. Final 1080×1920 render edilir.

## Ses miksajı

`audio/mix.py`, `score: cafe` cue'su ile majör, hafif tıngırtılı müziği seçer. Efektler: zorlanma, kayıt bip, rozet "pop", zil, gülüşme, yanlış cevap buzzer'ı, telefonun düşme sesi, alkış.
