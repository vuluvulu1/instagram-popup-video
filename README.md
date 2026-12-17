# Popup Video for Instagram

Firefox eklentisi. Instagram'da beğendiğin videolara bakarken bir videoya tıklayınca ayrı sayfa
açılıyor, geri dönünce liste en başa atıyordu. Bu eklenti videoyu sayfanın üstünde bir pencerede
açıyor, arkadaki liste olduğu yerde kalıyor.

![Beğenmeler listesinin üstünde açılan video](docs/screenshots/popup-tr.png)

## Özellikler

- Gönderi veya reel'e tıklayınca pencerede oynar, sayfa değişmez.
- Sol/sağ ok ile önceki/sonraki gönderi, boşluk ile durdur/oynat, Esc ile kapat.
- Son baktığın gönderi listede mavi çerçeveyle işaretlenir.
- "Instagram'da aç" gönderiyi yeni sekmede normal açar (yorum yazmak, beğenmek için).
- Beğenmeler (Hareketlerin > Etkileşimler), Kaydedilenler, profil ve Keşfet sayfalarında çalışır.

Sadece `www.instagram.com` üzerinde çalışır, başka izin istemez. Veri toplamaz, hiçbir sunucuya
bir şey göndermez. Kodun tamamı [`content.js`](content.js) içinde.

## Kurulum

Firefox Eklentileri sayfası: Mozilla incelemesi bitince buraya eklenecek.

Elle denemek için:

1. Repoyu indir.
2. Firefox'ta `about:debugging#/runtime/this-firefox` adresini aç.
3. "Geçici Eklenti Yükle..." ile `manifest.json` dosyasını seç.
4. Instagram sekmesini yenile.

## Nasıl çalışıyor

Beğenmeler sayfasındaki kutular bağlantı değil. Instagram gönderiyi `history.pushState("/p/KOD")`
ile açıyor. Eklenti bu çağrıyı yakalıyor, gönderi kodunu alıyor ve çağrıyı hata ile durduruyor,
Instagram da sayfa değişimini iptal ediyor. Gönderinin videosu instagram.com'un kendi kullandığı
`/api/v1/media/<id>/info/` isteğiyle alınıyor. Bu istek başarısız olursa Instagram'ın embed
görünümü gösteriliyor.

Bağlantı olan sayfalarda (profil, kaydedilenler) tıklama doğrudan yakalanıyor.

Instagram sitesini değiştirirse bozulabilir, öyle olursa issue açın.

## Geliştirme

`build.ps1` Mozilla'ya yüklenecek zip'i `dist/` içine oluşturur.
`test/test.html` bağlantı yakalama için yerel test sayfası, `docs/demo.html` ekran görüntüleri
için kullanılan sahte sayfa.

## English

Firefox add-on that opens Instagram posts and reels in a popup instead of a new page, so the
list behind it (Likes, Saved, profiles) keeps its scroll position. Arrow keys for next/previous,
Esc to close. Runs only on www.instagram.com, collects no data. Not affiliated with Instagram or Meta.

MIT lisansı.
