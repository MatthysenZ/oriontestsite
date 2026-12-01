# Orion website (local draft)

A static page: plain HTML, CSS and a little JavaScript. No framework, no build
step, nothing loaded from other websites. Open `index.html` in a browser, or
serve the folder, and it runs. 

Structure follows a video-led landing page: a full-screen hero video, feature
sections that each pair a heading with a media panel, a tile grid, quotes, and
a closing call to action. The layout and the video behaviour are built; the
words and the media are placeholders.

## What to replace

Everything in `assets/` is generated filler, marked PLACEHOLDER on the image
itself. Drop your own files in at the same names and nothing else needs editing:

| File | Used for | Suggested |
| --- | --- | --- |
| `hero.mp4` + `hero.jpg` | Full-screen hero, loops silently | 1920x1080, 6-12s, no audio track |
| `gameplay.mp4` + `gameplay.jpg` | Portrait gameplay beside the first feature's words | A phone screen recording, 1170x2532; no audio track |
| `feature-1..3.mp4` + `.jpg` | The remaining feature panels | 1600x900, 16:9, short loop |
| `trailer.mp4` | Opens in the lightbox, with sound | Your real trailer |
| `tile-1..4.webp` | The four phone screens in the Journey section | 540x1170, phone proportions |
| `outro.mp4` + `outro.jpg` | Full-screen closing section, loops silently | 1920x1080, same treatment as the hero |
| `orion-wordmark.png` | The ORION lockup in the nav bar | Transparent background, 54px tall or more |
| `journey-backdrop.webp` | Background of the whole tile section | 2560px wide, dark; a gradient holds it back |
| `word-game-txt-badge.svg` | The WORD GAME wordmark heading the first feature section | Supplied; 520x46 |
| `journey-wordmark.webp` | Heads the tile section, in place of a written heading | Transparent. The current file is 116px tall, which caps its display at 58px; a 232px-tall export allows 84px |

The portrait section assumes a current iPhone's 19.5:9 screen. Footage from an
older 16:9 device needs `--shot-ratio:9/16` on `.feature-portrait-in`, and
`--shot-left` on the section swaps the sides on a wide screen.

Each poster `.jpg` is what shows before its video loads, so it should be a frame
from that video rather than a different picture.

The copy lives in `index.html` in plain view. Every placeholder line is written
as one, so searching for "Placeholder" finds them all.

## How the video behaves

- **Nothing downloads until needed.** Each `<source>` holds its file in
  `data-src` until the video is within 400px of the screen. Landing on the page
  costs the posters, not the clips.
- **A clip plays only while on screen** and pauses when it leaves, or when the
  tab goes to the background.
- **Autoplay is a request.** iOS Low Power Mode and Data Saver refuse it. A
  refusal puts a play button over the frame rather than leaving a still that
  looks broken.
- **Muted and `playsinline`** are what make autoplay allowed at all, and what
  stop iPhones taking the video fullscreen on play. Sound only ever happens in
  the trailer lightbox, after a tap.
- **Reduced motion is respected.** Someone whose system asks for less motion
  gets posters and play buttons, never a loop that starts on its own.

Keep hero and feature clips free of an audio track entirely: it is weight that
can never be heard.

The nav lockup is displayed at 18px tall, so supply it at 54px or more for a
retina screen. An SVG is better than a PNG if you have one: it stays sharp at
any size and weighs less. To use one, change the extension in the nav `<img>`
and drop the height requirement.

## Fonts

Archivo at its Expanded width sets the display type; Montserrat sets the text.
Both are served from `assets/fonts/` as variable woff2 files, 172KB in all,
latin and latin-ext subsets only.

They are **not** loaded from Google. A Google Fonts `<link>` sends every
visitor's IP address to Google before the page renders, which a German court
ruled an unlawful transfer under the GDPR in 2022, and which our privacy policy
does not cover: it names Google only for AdMob. Self-hosting keeps the policy
accurate and is faster, since there is no third-party DNS lookup, connection and
round trip in front of the first paint.

Both faces are under the SIL Open Font Licence, which permits this.

To change weights or add a subset, re-run the fetch against the Google Fonts
CSS2 API and drop the new files in beside the others; `css/fonts.css` is
generated, so edit it only to adjust `font-display` or the local paths.

## App Store links

All three point at the tracked campaign link:

- the nav button reports as `website-nav`
- the two App Store badges report as `website-home`

`website-nav` is a new campaign token. It needs adding to `MARKETING.md` in the
orioncrosswords repository when this site goes live.

## Not yet done

- Real copy and media.
- Social preview tags, favicon, canonical URL.
- `/help`, `/privacy` and `/tos` are linked but live in the other repository.
