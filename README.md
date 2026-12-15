# Victor Blue Website v3: "antes, ahora y nunca"

Plain HTML, CSS and JS, no build step. Hosted on Netlify at www.victorbluepr.com.
Author: Victor J. Hernandez Davila

## The idea

The site is the record. The first screen is the front cover. The words ANTES, / AHORA / Y / NUNCA / VICTOR / BLUE
stay pinned to the corners of the screen, set the way they are on the cover, and work as the menu:

| corner | goes to |
| --- | --- |
| ANTES, | past shows (the poster wall) |
| AHORA | the album (back cover tracklist + credits) |
| Y | videos + more releases |
| NUNCA | mailing list + booking |
| VICTOR | bio |
| BLUE | merch |

Scrolling off the cover flips the record over: the cover is pinned for one extra screen while the sleeve turns
in 3D and the room darkens into the back cover (`.cover.can-flip`, `--p` set in `main.js`; off for reduced motion).
The back of the sleeve is the real back cover (`images/aayn-back.jpg`).
The player is a little sleeve at the bottom with a record that slides out and spins while Spotify is open.
Section names (Y, BLUE) are set small like the cover's corner type, and the corner menu marks where you are with a glowing dot.

## Files

- `index.html`: all content
- `styles.css`: design (colors at the top, in `:root`, sampled from the cover)
- `main.js`: corner colors, mini player, draggable wall, videos, cursor
- `images/`: compressed images; `images/live/`: the old live GIFs turned into small MP4 loops

## Common updates

**Announce a show:** edit the blue sticky note on the wall (`class="item note"`) in `index.html`.

**Show poster on the cover:** `<figure class="gig">` in `index.html` (commented out between shows), taped to
the album sleeve. Uncomment it for the next show and swap the image, alt text, link and `data-until` date; it
removes itself once that date has passed. After a show, turn the note back into "¿?".

**Show recap video:** `<figure class="recap">` at the top of the shows section. Encode new recaps for the web
(H.264 MP4, not the phone's HEVC .mov), e.g.
`ffmpeg -i RECAP.mov -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k images/live/recap-NAME.mp4`.

**Add a poster to the wall:** copy a `<figure class="item poster">` block. `--x`/`--y` = position on the wall (%),
`--w` = width (%), `--r` = tilt.

**Turn a GIF into a loop:**
`ffmpeg -i clip.gif -movflags +faststart -pix_fmt yuv420p -vf "scale=640:-2,fps=12" -c:v libx264 -crf 27 -an clip.mp4`

**Booking email:** search for `TODO` in `index.html`.

The email sign-up uses Netlify Forms (Netlify → Forms → `fans`).

**Photo roll:** `<div class="rollo">` under the recap. Each frame is `images/live/tito/NN.jpg` (560px tall
thumbnail) plus `NN-full.jpg` (1800px, opens on tap). Make them with
`sips -s format jpeg -s formatOptions 72 --resampleHeight 560 IN.jpg --out NN.jpg` and
`sips -s format jpeg -s formatOptions 74 -Z 1800 IN.jpg --out NN-full.jpg`. `is-pick` circles a frame in grease pencil.

**Songs on the back cover:** each title's `data-play` is its Spotify track URI; the player loads that song
through Spotify's iFrame API (falls back to a plain embed). The paper note under it is `.scatter__note`.

**Fan notes:** fans write on the blank note at the bottom of the wall (Netlify → Forms → `notas`). To pin one
up, add it to the wall:
`<div class="item note--fan" style="--x:..%;--y:..%;--w:18%;--r:-2deg"><p>the note</p><p class="note__from">— name</p></div>`.
