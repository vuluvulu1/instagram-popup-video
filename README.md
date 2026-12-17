# Popup Video for Instagram

A Firefox add-on. When you browse your liked videos on instagram.com, clicking one opens a new
page, and going back puts you at the top of the list again. This add-on opens the video in a
popup on top of the page instead, so the list behind it stays where it was.

![A video playing in a popup over the Likes list](docs/screenshots/popup-en.png)

## Features

- Click a post or reel and it plays in a popup. The page doesn't change.
- Left/right arrow for previous/next post, Space to pause, Esc to close.
- The last post you viewed is outlined in blue in the list.
- "Open on Instagram" opens the post normally in a new tab (to comment or like).
- Works on Likes (Your activity > Interactions), Saved, profiles and Explore.

It runs only on `www.instagram.com` and asks for no other permissions. It collects no data and
sends nothing to any server. All of the code is in [`content.js`](content.js).

## Install

Firefox Add-ons page: will be added here after Mozilla's review.

To try it manually:

1. Download the repo.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click "Load Temporary Add-on..." and select `manifest.json`.
4. Reload your Instagram tab.

## How it works

The tiles on the Likes page are not links. Instagram opens a post by calling
`history.pushState("/p/CODE")`. The add-on hooks that call, takes the post code and makes the
call throw, which makes Instagram cancel the page change. The video itself is loaded with
`/api/v1/media/<id>/info/`, the same request instagram.com uses. If that request fails, the
popup shows Instagram's embed view instead.

On pages with real links (profiles, Saved) the click is intercepted directly.

If Instagram changes its site this may break. Please open an issue if it does.

## Development

`build.ps1` creates the zip for addons.mozilla.org in `dist/`.
`test/test.html` is a local test page for the link-click path, and `docs/demo.html` is the mock
page used for the screenshots.

## Türkçe

Instagram'da beğendiğin videolara bakarken bir videoya tıklayınca ayrı sayfa açılıyor, geri
dönünce liste en başa atıyor. Bu Firefox eklentisi videoyu sayfanın üstünde bir pencerede açar,
liste yerinde kalır. Ok tuşlarıyla önceki/sonraki gönderiye geçilir, Esc ile kapanır. Sadece
www.instagram.com'da çalışır, veri toplamaz.

Not affiliated with Instagram or Meta. MIT License.
