# yaash-brand-presence

The "More apps" page that every Yaash app opens from its Settings screen, and the public directory of Yaash apps.
Live at https://yaashschool.github.io/yaash-brand-presence/

- `index.html` — the page. One file, no libraries, works offline after the first visit.
- `apps.json` — every app, grouped into suites. Edit this to add an app or move it between suites.
- `tools/refresh-store-assets.mjs` — run by hand to pull real icons, screenshots and ratings from the stores into `apps.json`.

## Opening it from an app

```
https://yaashschool.github.io/yaash-brand-presence/?from=printer&platform=android&theme=dark&back=1
```

| Parameter | Values | What it does |
|---|---|---|
| `from` | the app's Play package name, e.g. `com.yaash.printer`, or its `id` from apps.json, e.g. `printer` | Hides the calling app, and shows its suite first |
| `suite` | `business`, `kids` (shown as Education), `wellness`, `games`, `utilities` (also `education`, `learning`, `game`, `health`, `lifestyle`) | Puts this suite first. Always wins over the suite worked out from `from` |
| `platform` | `android`, `ios` | Forces the native look. Without it the page detects the phone; wide browsers get the desktop grid |
| `theme` | `light`, `dark` | Matches the app's theme. Without it the page follows the phone |
| `back` | `1` | Shows a back button that asks the app to close the screen |
| `layout` | `mobile`, `desktop` | Forces a layout |

Play Store links get an install referrer (`utm_source=yaash_<from>&utm_medium=more_apps`), so cross-installs show up in Play Console's acquisition reports.

With no parameters every app shows and the suite named by `defaultSuite` in apps.json (Business) comes first.

With `platform=ios` (or on an iPhone) Android-only apps are hidden. Apps with an App Store link, web tools and Chrome extensions still show.

## apps.json fields the page reads

- `defaultSuite`: the suite shown first when the link has no `suite` or `from`.
- `logoUrl`, `tagline`: the footer logo and line under the list.
- `shortName`: a second line under an app's name. It only shows when it adds words that aren't already in the name.
- `connectivity`: `offline` shows "Works offline"; `online-plan` shows "Needs internet & a plan" (for apps that run on Yaash's servers). Leave it out to claim neither.
- `iconUrl`: the store's own icon link, so no icon files live in this repo.

## Which value to pass as `from`

Pass the app's Play package name, e.g. `from=com.yaash.printer`. It never changes, while display names often do. The short `id` from apps.json (`from=printer`) works too, and both give the same result, including the install referrer.

| App | Suite | `from` id | Play package name |
|---|---|---|---|
| Bluetooth Thermal Printer | `business` | `printer` | `com.yaash.printer` |
| Yaash GPS Camera | `business` | `gpscamera` | `com.yaash.gpscamera` |
| Yaash Biometric Attendance | `business` | `attendance` | `com.yaash.biometric_attendance` |
| Image to PDF Converter | `business` | `imagetopdf` | `com.yaash.image_to_pdf` |
| DPM Scanner | `business` | `dpmscanner` | `com.yaash.partmark` |
| Academy Management System | `business` | `academy` | `com.yaash.academy_management` |
| Promo - Video Marketing Studio | `business` | `promo` | `com.yaash.promo` |
| Yaash Mart | `business` | `mart` | `com.yaash.customer` |
| Yaash Market | `business` | `market` | none (web app) |
| Yaash ClarifAI | `business` | `clarifai` | none (Chrome extension) |
| EDU Reels | `kids` | `edureels` | `com.yaash.bsbreel` |
| Exam Guide | `kids` | `examguide` | `com.yaash.exam_guide` |
| Marine Ques | `kids` | `marineques` | `com.yaash.marineques.marine_ques` |
| Story Book | `kids` | `storybook` | none (web app) |
| MediCue | `wellness` | `medicue` | `com.yaash.medicue` |
| திருக்குறள் - The Life Lesson | `wellness` | `thirukkural` | `com.yaash.thirukkural` |
| Kids.Logic.init(365) | `games` | `kidslogic` | `com.yaash.kids_logic_init` |
| Logic Gates Game | `games` | `logicgates` | `com.yaash.gate_game` |
| P2P Chess | `games` | `p2pchess` | `com.yaash.p2pchess` |
| Naana Neeya - Fast Tap Battle | `games` | `naananeeya` | `com.yaash.naana_neeya` |
| TopDownShooter 2D | `games` | `topdownshooter` | `com.yaash.fireshooter` |
| Heart to Heart | `games` | `hearttoheart` | `com.yaash.heart_to_heart` |
| Trust Cam - Yaash | `utilities` | `trustcam` | `com.yaash.trustcam` |
| QR Studio | `utilities` | `qrstudio` | `com.yaash.qrstudio` |
| Duo Moment - Dual Camera | `utilities` | `duomoment` | `com.yaash.dual_camera` |
| Phone Automation | `utilities` | `automation` | `com.yaash.automation` |
| Yaash NFC Tools | `utilities` | `nfctools` | `com.yaash.nfc_tools` |
| EMI CalC | `utilities` | `emicalc` | `com.yaash.emicalc` |

## Talking to the app (optional)

Register a JavaScript channel named `YaashBridge`. The page sends JSON strings:

- `{"action":"open","url":"https://play.google.com/...","app":"gpscamera","from":"printer"}` — open the store
- `{"action":"close"}` — the back button was pressed

Flutter (`webview_flutter`):

```dart
controller
  ..setJavaScriptMode(JavaScriptMode.unrestricted)
  ..addJavaScriptChannel('YaashBridge', onMessageReceived: (m) {
    final msg = jsonDecode(m.message);
    if (msg['action'] == 'open') launchUrl(Uri.parse(msg['url']), mode: LaunchMode.externalApplication);
    if (msg['action'] == 'close') Navigator.of(context).pop();
  })
  ..loadRequest(Uri.parse('https://yaashschool.github.io/yaash-brand-presence/?from=printer&platform=${Platform.isIOS ? 'ios' : 'android'}&theme=${isDark ? 'dark' : 'light'}&back=1'));
```

Without the channel, store links open as normal links, so the WebView should send `play.google.com` and `apps.apple.com` links to the system.

## Refreshing store icons and screenshots

```
node tools/refresh-store-assets.mjs
```

Needs Node 18 or newer. It reads each app's Play, App Store or Chrome Web Store page and writes `iconUrl`, `store.android` and `store.ios` (screenshots, rating, review count) into `apps.json`. The images stay on the stores' own servers. Run it again whenever a listing changes, then commit `apps.json`.
