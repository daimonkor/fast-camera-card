# Fast Camera Card — what's new

Every change a user can notice goes here: a new version is a new section at the top,
`## <version> — <date>`, then one plain sentence about the release and
"Added / Fixed / Changed" in plain words. The section becomes the GitHub release notes,
which Home Assistant and HACS show in the update dialog.
`python3 tools/changelog.py draft` collects "Unreleased" from commits (feat/fix/change),
`python3 tools/changelog.py release X.Y.Z` turns it into the version section and sets the version everywhere.

## 1.39.0 — 25.12.2026

An optional middle stream for weak links, and the quality button tells the truth.

### Added
- A new `mid` option: a middle stream between the original and the light one. In Auto an opened camera steps down original → middle → light and climbs back by itself. It is also a choice in the quality menu.

### Fixed
- The quality button under a live camera showed the quality a recording would get, not what was playing.

### Changed
- With "Original" chosen by hand, the light stream under it stops, so it does not take from the link.

## 1.38.3 — 25.12.2026

Events of the gallery open sooner on a mobile network.

### Fixed
- On a mobile or slow link an event of the gallery opens as the light stream, not the full-size clip.

## 1.38.2 — 25.12.2026

A recording starts sooner after a tap on the timeline.

### Fixed
- A tap on the timeline shows the recording sooner: the server starts encoding at the chosen moment, not up to 10 s before it.

## 1.38.1 — 25.12.2026

Recordings keep playing on a slow link and past a damaged clip.

### Fixed
- Auto leaves the original recording for the light stream before a slow link stops the picture, not after several stops.
- Auto sees a slow piece of the original while it is still loading.
- One damaged clip, or one in which the camera changed its resolution, no longer stops a recording at 720p and lower.

## 1.38.0 — 25.12.2026

On a weak or mobile link an opened camera falls back to its light stream.

### Changed
- In Auto on a mobile network (where the browser reports it) an opened camera stays on its light stream.
- In Auto, when the original keeps freezing, the card switches to the light stream.
- While a camera is open, the other cards on the dashboard pause.

## 1.37.5 — 25.12.2026

Recordings stay clear across a change of the camera's encoder settings.

### Fixed
- Recordings no longer turn grey or striped where the camera's encoder or its settings changed (Frigate 0.17+).
- A recording no longer freezes after a step from the original down to 720p and lower.

## 1.37.4 — 25.12.2026

A frozen picture comes back sooner.

### Fixed
- When the picture froze while the sound went on, the card waited about 5 seconds before reconnecting. Now it waits about 3.

## 1.37.3 — 25.12.2026

A picture frozen in Firefox now comes back by itself.

### Fixed
- In Firefox the picture could freeze for good, for example after the camera's resolution changed. The card now notices it and reconnects.

## 1.37.2 — 25.12.2026

Firefox now keeps showing the frame rate in an opened camera.

### Fixed
- In Firefox the frames-per-second number disappeared a couple of seconds after a camera was opened and did not come back.

## 1.37.1 — 25.12.2026

The frame rate and camera name stay readable when a camera is opened.

### Fixed
- The frames-per-second number no longer disappears for a couple of seconds when a camera is opened or closed.
- In an opened camera without a timeline, the camera name no longer lies over the resolution.

## 1.37.0 — 25.12.2026

The card takes the shape of the camera's picture, on the dashboard and when opened, also when the camera's resolution changes.

### Added
- The card on the dashboard takes the shape of the camera's picture (4:3, 16:9…) instead of always being 4:3 with the edges cut off. When the camera's resolution changes, it follows without a page reload, and it remembers the shape for the next load.

### Fixed
- An opened camera could get black bands when its original and its SD stream have different shapes.
- The ⋮ menu fits inside a low card: it moves up, and scrolls when there is still no room.

## 1.36.0 — 24.12.2026

The badge in the corner of the picture now shows frames per second next to the resolution.

### Added
- The badge shows how many frames per second are really shown, next to the resolution, e.g. `2048×1536 · 15 fps`, live and in recordings. On a narrow tile it appears when the camera is opened.

## 1.35.3 — 24.12.2026

On a phone the buttons of an open camera stay clear of the status bar and the camera cutout, upright and sideways.

### Fixed
- On a phone the buttons of an open camera no longer lie under the status bar, the camera cutout or the home strip, upright and sideways.
- A camera opened with the phone held sideways fills the screen instead of shrinking to a strip.

## 1.35.2 — 22.12.2026

The Create backup switch is now there when you update from the HACS / Marketplace page too.

### Fixed
- The Update button on the HACS / Marketplace page opened a dialog without the Create backup switch. It now opens the card's own dialog, which has it, like add-ons do.

## 1.35.1 — 22.12.2026

The camera window on a computer takes the shape of the picture at once, without black bands at the sides.

### Fixed
- The opened camera could show black bands left and right of the picture when the buttons under it took two rows.

## 1.35.0 — 22.12.2026

Live video starts faster everywhere, most of all in the Home Assistant app on Mac: about 2–3 seconds instead of 10–12.

### Added
- Quick live video for the Home Assistant app on Mac (and any browser that plays HLS only). The integration passes the camera's own stream on in half-second pieces, nothing is re-encoded: the picture is there in 2–3 s, and at once if the camera was watched in the last 2 minutes. Home Assistant's own HLS, which needs 10–12 s after a break, stays as the fallback.
- While the video is still starting, the still picture keeps moving, so the tile shows what happens now from the first moment.

### Fixed
- Live video in browsers appeared a second later than it could and stayed that second behind: the decoder was waiting for frames that never come. The card now tells it not to.
- When a camera refused the connection for a moment, the card waited silently for 20 seconds. It tries again after half a second.
- Now and then the dashboard showed "Custom element doesn't exist: fast-camera-card" instead of the camera until the page was reloaded.
- "No signal" no longer appears in the Mac app while Home Assistant is still preparing the video.
- A light copy of a camera with one stream only starts about 2 seconds sooner.

### Changed
- In the Mac app a tile now plays the camera's sub-stream, like everywhere else; the full picture comes when the camera is opened.
- Live HLS in Chrome is played by hls.js, not by Chrome's own new player, which gives up on some streams.

## 1.34.7 — 20.12.2026

The header of the camera popup is back in the Home Assistant app on Mac.

### Fixed
- The popup on a computer shows its header (buttons and ✕) in the Home Assistant app on Mac and in Safari: it no longer sits in a fixed layer that WebKit clipped away.

## 1.34.6 — 15.12.2026

The popup on a computer no longer opens with black bands at the sides.

### Fixed
- The popup on a computer opens at the picture's own shape at once, without black bands on the left and right until HD arrives.

## 1.34.5 — 15.12.2026

The camera popup always opens on top of its blurred background.

### Fixed
- Opened in the first seconds after the dashboard loaded (while the cards are still fading in), the popup showed only the blurred background. The background now lives together with the popup, so the popup is always on top of it, whatever the card's fade or a theme does to the card.

## 1.34.4 — 15.12.2026

The card's update shows up only once in Settings → Updates again.

### Fixed
- Newer HACS registers its update entities under the name «marketplace», so the card no longer found HACS's entry: the update showed twice, and installing it skipped HACS, which then still offered the version already installed. The card finds HACS under either name again, hides HACS's duplicate entry and installs through HACS.

## 1.34.3 — 15.12.2026

Choosing «Original» in the popup while watching live now really switches the picture to the original.

### Fixed
- The quality button next to the timeline changed only the quality of recordings: picked in LIVE after Auto had dropped to SD on a slow link, it showed «Original» while the picture stayed SD (640×480). It now switches the live picture too, and the ⋮ menu and this button always show the same choice.

## 1.34.2 — 14.12.2026

The camera picture no longer jumps when the popup opens.

### Fixed
- The picture no longer jumps up ~1 s after the popup opens.

## 1.34.1 — 14.12.2026

Camera cards no longer jump down while the dashboard is still loading.

### Fixed
- On page load a camera card stays invisible (its place kept, the stream already starting) until the cards and badges above it have finished loading, then fades in where it stays (at most 3 s).
- The card file is now cached by the browser and the app and sent compressed (~105 KB instead of ~330 KB), so cameras appear sooner on a slow link.

## 1.34.0 — 13.12.2026

The timeline now works like the Reolink app: the playhead is a fixed line in the centre and the scale moves under it.

### Added
- Timeline like the Reolink app: the playhead line stays in the centre and the scale moves under it, exactly as fast as the video (or the clock when live); the right half shows what comes next, the future is hatched.
- Drag the timeline (finger or mouse) to scroll it in time: the recording pauses, the time under the line shows above it, resting the finger shows that moment, and on release it plays from there. A quick flick rolls on and slows down.
- A tap / click on the timeline: that point glides to the centre line and plays (a tap on an event mark plays that event). Two fingers or the mouse wheel zoom around the centre; a sideways trackpad swipe or Shift + wheel scrolls.
- − / + buttons next to the window length zoom the timeline out / in (×2).
- ‹ › and the calendar play that day from its first recording.
- Released in a gap near a recording (closer than ~20 px), the scale sticks to its edge: right after a clip it plays that clip's last 3 s, right before one it plays from its start; the edge glows yellow while you drag. Farther away it plays the next recording as before.
- Time labels on the timeline are as dense as its width allows (every minute on a desktop at 10 min, every 2 min on a phone), bigger, and reach the right edge.
- Fast playback (2×–8×) in Auto switches to the original from the next segment when the link carries it, so 8× really plays at 8× (HA's encoder makes only ~2×); no pause at the switch. The speed button shows the real speed when the link can't keep up ("8× · 2×").

### Fixed
- 8× no longer jumps 8 → 1 → 8 on a slow link: it plays at the fastest speed the buffer holds, and keeps 8× after a source change.
- Live: the time row shows the clock (no panel jump when touching the timeline), + works down to 10 min, the 6 h window loads fully, and the recording bar stops at now.
- A tap into a gap follows the next recording instead of staying on the empty spot.
- Pinch / drag on the timeline no longer lags on phones: the timeline redraws once per frame, overlapping event marks are drawn once, and the marks no longer re-lay the whole panel (6× slowed CPU: long tasks during a pinch 80 → 14).
- The popup no longer jumps in size by ~50 px while you watch: the event legend row keeps its place when no events are in view, and in a popup narrower than 820 px the date / zoom controls always sit on their own line.

## 1.33.29 — 12.12.2026

The ⋮ button moved to the end of the top bar, right before ✕ in the popup.

### Changed
- ⋮ now comes after the fullscreen button (last action before ✕, as in Material 3).

## 1.33.28 — 12.12.2026

The ⋮ menu now opens right under its button, in the desktop popup and on the tile.

### Fixed
- The ⋮ menu opened at the right edge of the picture (under fullscreen and ✕); now it drops down right under ⋮.

## 1.33.27 — 12.12.2026

Your own car (or any object Frigate recognises by name) is marked as «Known» on the timeline.

### Added
- Known objects: list the sub labels you know in `nvr.known_sub_labels` (editor: «Known objects (sub labels)»), for example `gruzovik` from Frigate object classification. Their events get a white mark on the timeline and their own «Known» legend chip with a count (tap it to hide / show them), and are no longer counted as Vehicle or Person. The event card says «Known: gruzovik», the gallery «Known · Gruzovik». Nothing is removed, and Frigate alerts and notifications are not affected.

## 1.33.26 — 09.12.2026

Record a video clip straight from the card.

### Added
- A record button next to the photo button: tap ● and a red timer (● 00:42) counts at the bottom of the picture; tap ■ or the timer and the clip is saved as Camera_YYYY-MM-DD_HH-MM-SS.mp4 (WebM in browsers that cannot write MP4). The switch to HD or a quality change during the recording does not break the file, and sound is recorded when the camera sends it. On a phone the clip opens the share sheet, in the HA app it goes to downloads. A recording stops by itself after 30 minutes. It can be hidden with `show_record: false`.

## 1.33.25 — 09.12.2026

Pause is back in Chrome's picture-in-picture window.

### Fixed
- Chrome: the picture-in-picture window has pause / play again. A camera with a microphone used to turn it into a video-call window with only a crossed-out microphone in it. The microphone stays on the card.

### Added
- The card's own picture-in-picture window (HTTPS) has a big pause / play button in the middle; the space bar does the same. Pause stops the camera streams, so no traffic is used.

## 1.33.24 — 09.12.2026

A sharp picture-in-picture window in Firefox.

### Fixed
- Firefox: the picture-in-picture button is back, and the window switches from the light stream to HD a few seconds after it opens, instead of staying blurry. It no longer closes or freezes on that switch.
- The sound button inside the browser's picture-in-picture window now works on every press. Before, it often muted only the HD picture while the sound kept playing.

## 1.33.23 — 09.12.2026

The card now speaks Ukrainian.

### Added
- Ukrainian interface: with Home Assistant set to Ukrainian, the card, its menus, messages and visual editor, and the integration's setup and repair texts are in Ukrainian.

## 1.33.22 — 09.12.2026

A tidier menu in the popup.

### Changed
- "Expand" is no longer in the ⋮ menu inside the popup or in fullscreen, where the picture is already as big as it gets. The tile's menu still has it.

## 1.33.21 — 09.12.2026

A bigger camera popup on the desktop.

### Changed
- On the desktop the camera popup and the expanded view now fill the browser window, leaving a small margin, instead of stopping at a fixed width.

## 1.33.20 — 09.12.2026

The popup's close button is now inside its header.

### Changed
- On the desktop the popup's close button (✕) is now the last button in its header strip, at the right end, as in Material 3 dialogs.

## 1.33.19 — 09.12.2026

The popup's close button moved up.

### Changed
- On the desktop the popup's close button (✕) now sits above the window's top right corner, like in Material lightboxes, instead of beside the button strip.

## 1.33.18 — 08.12.2026

Updates with a backup, like add-ons.

### Changed
- Fast Camera Card has its own update entry with Home Assistant's "Create backup" switch, the same as add-ons and ESPHome. With it on, Home Assistant makes its own backup (Settings → System → Backups) before installing the new version through HACS (or from GitHub without HACS). To go back, restore that backup.
- HACS's own update entry for Fast Camera Card is hidden, so the update is not listed twice.
- The integration's own copies and rollback from 1.33.15 are removed (their folder is deleted on start).

## 1.33.17 — 08.12.2026

Cameras recover from an HA restart without reloading the page.

### Fixed
- After an HA restart the "Frigate integration is not installed" message goes away by itself: the card asks Home Assistant directly every few seconds and on Retry instead of trusting the page's list, which can stay stale.

## 1.33.16 — 08.12.2026

A neater popup on the desktop.

### Changed
- Desktop popup: the buttons sit in a strip above the picture and no longer cover the camera's name and clock.
- Desktop popup: the close button is a round button outside the window, at its top right. Esc or a click on the dimmed page around the popup closes it too.

## 1.33.15 — 08.12.2026

A broken update no longer leaves you without cameras.

### Added
- The integration saves a copy of itself after every start that works (the last 2 versions, in `.fast_camera_backup`). If a new version does not start, it puts the saved one back, runs it and tells you in a notification.
- `fast_camera.rollback` goes back to the previous saved version by hand (when an update starts but works badly), `fast_camera.backup` saves a copy now.

## 1.33.14 — 08.12.2026

Cameras come back by themselves after a Home Assistant restart.

### Fixed
- After an HA restart cameras no longer get stuck on "The Frigate integration is not installed": the card waits while HA starts, picks Frigate up as soon as it loads, and Retry checks again.

## 1.33.13 — 08.12.2026

The desktop popup fits the picture.

### Fixed
- The desktop zoom popup follows the picture's shape: it resizes when the original replaces the 16:9 preview or the timeline panel grows, so there are no black bands at the sides.

## 1.33.12 — 08.12.2026

A clearer timeline in live view.

### Changed
- In live the +10 s and speed (1×) buttons on the timeline are shown disabled, they only work in a recording.
- −10 s still jumps into the recording.

## 1.33.11 — 08.12.2026

The timeline date fits on a phone.

### Fixed
- When the timeline window spans two days (24 h, for example), the date shows as a short range "07.12 – 08.12" instead of a cut "07.12.2026…", so it fits on a phone.

## 1.33.10 — 08.12.2026

The picture's resolution is always visible, at the bottom.

### Changed
- The quality badge shows only the resolution of the picture that plays now (for example 2048×1536 or 640×480), without the word "Original". It is there whenever video plays, live or a recording, in SD too.
- The badge moved from the top right to the bottom: in the tile it sits in the bottom right corner (bottom left while the buttons are shown), in the open view and fullscreen it sits in the bottom left corner of the picture, just above the timeline.

## 1.33.9 — 08.12.2026

A calmer loading look: only the thin bar, no spinner.

### Changed
- While a camera or a recording loads, only the thin moving bar at the bottom of the picture shows; the round spinner is gone. The label that says why a recording is slow (camera sends / downloading · KB/s) stays.

## 1.33.8 — 07.12.2026

The Fast Camera server works with any recording, not only Frigate.

### Added
- The multi-quality player (one player, quality changes without a pause) now works for any recording Home Assistant can play, not only Frigate. A Reolink file without the camera's light copy gets it too.

### Changed
- The card decides by what a recording source can do (its own light copy, one recording at a time, a slow search on the camera's card), not by its brand. A new recording source gets every feature without changes in the card.

## 1.33.7 — 07.12.2026

Recordings start faster and keep Home Assistant's CPU low.

### Fixed
- Other cameras stop their live video again while a recording plays. Since 1.33.6 they kept streaming, and the server's live copies took the CPU and the link from the recording.
- Auto picks the original for recordings only when the link has been fast for several downloads in the last 2 minutes, not after a single fast burst. Otherwise it starts at the lightest level and steps up.
- When the player steps down to a lighter level, the server stops encoding the heavier one at once (two levels at a time kept Home Assistant's CPU at 70–88%).

## 1.33.6 — 07.12.2026

Back in the Home Assistant app, a double tap opens the pinch popup, and recordings start faster on slow links with far less load on Home Assistant.

### Fixed
- Back closes a popup every time, also one opened with a pinch right after closing the previous one with Back. Before, Back could send the Home Assistant app to the background.
- Live HD of a camera that is not in Frigate (a Reolink main stream over mobile data) no longer keeps a loading bar over a picture that already plays. In Auto it starts once the SD picture is up and gets 12 seconds; if the original does not come, the popup quietly stays on SD for 2 minutes (the status says SD). Choose Original or 720p in the quality menu to force either.
- The expanded view shows the whole picture: on phones with gesture navigation it was taller than the picture, so the sides were cut off (the camera name in the corner too).
- Recordings: Original chosen by hand is never switched to SD; it waits as long as the link needs. Only Auto adapts.
- A quality picked by hand (live or recordings) lasts while the view is open; the next open starts in Auto again. Choices stored by older versions are dropped: a test choice from long ago kept recordings on Original.
- Frigate recordings in Original play Frigate's own stream again, with nothing encoded on Home Assistant.
- The small loading spinner over a picture sits at the bottom centre, no longer under the zoom buttons.
- Recordings: the quality chip shows what really plays (no more "SD Original"), and the live status no longer stays on top of a recording.
- Reolink recordings in Original over a slow link show the camera's sub-stream file at once and switch to the original at the same moment once it arrives, instead of a 25-second wait.
- A recording that stops mid-play shows the loading spinner and why it waits (the camera sends / downloading · KB/s) again; the label had been switched off by mistake.
- The quality button keeps one size (A · Orig., A · 540p, SD), so the timeline bar no longer jumps between one and two rows when the quality changes.
- Changing the quality while a piece loads no longer plays a piece prepared for the old quality.

### Changed
- Reolink recordings in SD or Auto on a slow link play the camera's own sub-stream file (640×480) instead of compressing the main file on Home Assistant: no "Compressing" wait, a fraction of the data and no CPU load. The server compresses only when the camera has no sub-stream file.
- A double tap opens the same popup as a pinch, with the timeline and the buttons.
- The quality menu has a choice for each way: Auto, Original (the camera's own full quality; the status shows its size, e.g. Original 2560×1920), 720p (the copy made by the Fast Camera server, for cameras not in Frigate) and SD. A quality chosen by hand is kept, with no automatic fallback. The recording quality button on the timeline also says Original instead of HD. Auto shows the original when the link carries it (Wi-Fi) and SD otherwise; the 720p copy is used only when chosen, because encoding a 2560×1920 camera keeps Home Assistant's 2 cores busy.
- Frigate recordings in Auto on a fast link play Frigate's own stream, so Home Assistant encodes nothing; the multi-quality copy is made only on a slow link, and it now uses far less CPU: the server reads the recording at twice real time instead of flat out and decodes it lighter.
- Recordings in Auto: when the original gives no picture within 4 seconds, or stalls, the card switches to the light stream at the same moment (the link estimate can be wrong on a busy Wi-Fi). A quality picked by hand still waits.
- The Fast Camera server no longer reads its files inside Home Assistant's event loop (Home Assistant logged a "Detected blocking call" warning).
- Reolink recordings from the camera's sub-stream file no longer say "Compressing for a slow connection": nothing is compressed, the camera is sending.
- While a recording downloads, the label also shows how much of the piece has arrived (an original Frigate piece is 4–6 MB, so on a slow remote link it shows progress instead of a frozen number).
- Recordings in Auto on a link not measured yet (a VPN such as Tailscale) start at the lightest level and step up as the link allows, so the first picture comes in a few seconds.

## 1.33.5 — 07.12.2026

Reolink cameras on mobile data, and Back in the Home Assistant app.

### Fixed
- A camera that is not in Frigate (for example a Reolink camera) no longer hangs on "No signal" over mobile data. The card tries WebRTC, then Home Assistant's HLS stream, then the light copy Home Assistant encodes, and remembers for 10 minutes which way worked for that camera. This also covers two cards showing the same camera.
- Back in the Home Assistant app closes the popup every time, also when it is opened again a few seconds after closing. Before, Back sometimes sent the app to the background.

## 1.33.4 — 07.12.2026

Back gesture and live video on a mobile link.

### Fixed
- The Android Back gesture closes a popup opened with a pinch. Before, Back skipped it and sent the Home Assistant app to the background with the popup still open.
- A live picture that freezes while the sound keeps going (seen over mobile data) now restarts by itself.
- A live stream that never starts no longer hangs on "Connecting…": after 20 seconds the card retries with a countdown, and the next try may use another way to reach the camera.

## 1.33.3 — 07.12.2026

Integration icon.

### Added
- Fast Camera Card has its own icon and logo in Settings → Updates, the integrations list and HACS (Home Assistant 2026.3 or newer).

## 1.33.2 — 07.12.2026

Version bump to check the update flow through HACS.

### Changed
- No changes to the card or the integration.

## 1.33.1 — 07.12.2026

Steadier quality on slow links.

### Fixed
- HD that does not start within 5 seconds falls back to SD from the tapped moment, whatever the measured speed (it could hang for 37 seconds).
- HD never shows "Compressing": nothing is compressed in HD.
- In Auto on a very slow link the picture no longer jumps between qualities: it goes up only with 10 seconds of video buffered, not in the first 10 seconds after a tap and not for 20 seconds after a step down.

## 1.33.0 — 07.12.2026

One install for the card and its server: a HACS integration.

### Changed
- The card now ships inside the Fast Camera integration. HACS installs and updates both in one step, and the integration loads the card on every dashboard: no dashboard resource to add.
- Moving from the old "Dashboard" install: remove the old card and its resource, then install the integration (see the README).

### Fixed
- A leftover old resource no longer loads the card twice.

## 1.32.0 — 07.12.2026

Recordings play like YouTube, even on 4G.

### Added
- Light recording stream for slow links: Home Assistant re-encodes Frigate recordings on the fly (360p / 540p / 720p) and the card switches quality inside one player, without grey frames or flicker.
- Auto / HD / SD button. Auto starts light and goes up to HD as the link allows; SD stays light.
- A still picture of the tapped moment appears at once, then the video.
- The card says why a recording is slow: the camera is searching its card, Home Assistant is compressing, or the video is downloading at N KB/s.
- Gaps in the recording are skipped to the next recording; with nothing recorded after the tap the card goes live.
- Light stream for Reolink recordings and for cameras with a single stream.
- The timeline shows a loading sweep while it switches between 1 h, 6 h, 24 h and the whole archive.

### Changed
- A new tap on the timeline stops the load still on its way: the older request can no longer finish later and win.
- Home Assistant encodes only the quality being watched, at low priority; nothing is encoded while you watch HD.
- Switching to HD keeps the current picture playing until HD is ready, with no black screen.
- If HD cannot start within 5 seconds, the card falls back to SD and says so; the quality button brings HD back.
- Fast playback slows to 1× while the buffer is thin instead of stalling.

### Fixed
- The loading label no longer flickers.
- A tap lands on the exact moment, and taps into another hour work.
- The window button keeps its label and wraps from the whole archive back to 1 h.
- A failed recordings lookup shows an error instead of jumping to live.

## 1.31.0 — 07.12.2026

Faster timeline on 4G.

### Changed
- Recordings start with a short piece first and load the rest behind it, sized to the measured link speed.
- Recordings play through hls.js wherever the browser supports it (Android with the built-in player could hang).
- While one card plays a recording, the other cards on the page pause their live video and resume afterwards.
- Timeline segments and events are cached, so the timeline opens faster.

### Fixed
- A tap no longer snaps to an event mark far from where you tapped (it could start 20–170 seconds early).

## 1.30.1 — 07.12.2026

Fixes for pinch-to-zoom.

### Fixed
- Rotating the phone while zoomed keeps the page layout.
- A fling or spring-back animation stops when the popup closes.
- Zoom limits follow the recording during archive playback.
- A trackpad pinch on a tile only opens the popup, like a touch pinch.

## 1.30.0 — 07.12.2026

Pinch-to-zoom like the Reolink app.

### Added
- The popup is a fixed player: the picture stays under your fingers, two fingers pan while zooming, zoom fills the black bands first, pinching under 1× springs back, double tap returns to 1×.
- A pinch on a tile opens the popup at 1×; the next pinch zooms.
- Optical zoom and PTZ buttons turn light over a dark picture.
