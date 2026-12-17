# Gizlilik

Bu eklenti hiçbir veri toplamaz, saklamaz ve göndermez.

Sadece `https://www.instagram.com/*` üzerinde çalışır. Bir gönderiyi göstermek için
instagram.com'un kendisinin yaptığı isteği (`/api/v1/media/<id>/info/`) tarayıcıdaki Instagram
oturumunla yapar. Gelen bilgi sadece pencerede göstermek için kullanılır, kaydedilmez.
Instagram dışında hiçbir sunucuya bağlanmaz. Analitik, çerez veya yerel depolama kullanmaz.

## Privacy (English)

This add-on does not collect, store or send any data. It runs only on www.instagram.com and
loads post data with the same request instagram.com makes, using your existing session. Nothing
is saved and no other server is contacted.
