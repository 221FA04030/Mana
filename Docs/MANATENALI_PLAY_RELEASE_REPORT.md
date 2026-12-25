# ManaTenali: release test report for Google Play

26 December 2026. App `com.manatenali.selfchi`, version 1.4 (code 5).

# NOT READY — CRITICAL ISSUES REMAIN

**Tested content:** commit `bd51b28` (`main`) plus the fixes below. **The fixes are not committed or deployed.**

**Where:** a throwaway database with made-up people, Chrome, and an Android 17 emulator. Production was only read. No real
emails, photo uploads or push messages were sent for this report.

## 1. What stands in the way

| # | Level | Issue | Who | State |
| --- | --- | --- | --- | --- |
| 1 | P0 | Community > Events crashes to "Something went wrong" **on the live site** (since commit `38b98a2`) | Deploy | Fixed and tested, not deployed |
| 2 | P0 | No way to delete an account. Google Play requires it in the app and on a web page | Deploy | Fixed and tested, not deployed |
| 3 | P0 | No privacy policy or terms page | Owner, deploy | Written in English and Telugu. The owner must check the text |
| 4 | P1 | People could not block each other. Google Play requires it where members publish | Deploy | Fixed and tested, not deployed |
| 5 | P1 | No contact address in the app or the privacy policy | Owner | Open: set `SUPPORT_EMAIL` in Render |
| 6 | P1 | Not tested on a real phone: the signed app, and push with the app closed or the phone locked | Owner | Open: steps in section 4 |
| 7 | P2 | Android sign-in was lost once after the app was closed | Watch during testing | Open: 1 of 91 restarts, cause unknown |

## 2. Automated results

The server, workflow, features, promotions, profile and admin suites ran on `0e3f71a` plus the fixes. The only app change after that is the width of
the menu. The other suites ran again on the final content.

| Suite | Result |
| --- | --- |
| Server unit and API tests | 429 of 429 passed |
| Website unit tests | 230 of 230 passed |
| Lint, production build | Clean |
| Home | 380 checks passed |
| Every page at every size (sweep) | 704 checks passed |
| Every button pressed | 338 checks passed |
| Every link followed | 284 checks passed |
| Whole workflows, as three people | 136 checks passed |
| Lists, filters, loading, failures (features) | 320 checks passed |
| Promotions / profile / admin / built site | 44 / 32 / 18 / 19 passed |
| Design rules, member and admin pages | Every page passes |
| Known vulnerabilities in what is shipped (`npm audit`) | 0 |

GitHub's checks were red on every recent push, because a Home test still expected 8 shortcuts and there are 10. The test is corrected.

## 3. Feature by feature

| Feature | Test case | Expected | Actual | Status | Evidence | Fix |
| --- | --- | --- | --- | --- | --- | --- |
| Sign up, sign in | Right and wrong details, limits, sign out | Clear answers, one session each | As expected | Passed | Server and website tests, emulator | None |
| Password reset | Request, use, expired link | Works once | As expected with a stand-in for email | Passed | Server tests | None |
| Password reset | A real email arrives | Email in the inbox | Not sent | Blocked | Needs a real inbox | None |
| Google sign-in | Button | Hidden while not set up | Hidden | Passed | Live options: off | None |
| Delete account | Password, wrong password, last Super Admin | All their content goes | As expected | Passed | `leaving.test.js`, `leaving.test.jsx` | New |
| Block a person | Block, unblock, see content, comment, phone number | Hidden, and refused with 403 | As expected | Passed | `leaving.test.js` | New |
| Profile, settings | Edit, language, theme, devices | Saved | As expected | Passed | `profile.mjs` | None |
| Community | Post, comment, like, edit, delete, report | Works | As expected | Passed | Workflows | None |
| Community | Events chip | The town's events | **Crashed** | Passed after fix | Press suite, new unit test | `CommunityPage.jsx` |
| Buy & Sell | Add, approve, find, contact, sold, delete | Works | As expected | Passed | Workflows, features | None |
| Bike, car and house rentals | Same, with filters and Call Owner | Works | As expected | Passed | Workflows, features | None |
| Events | Add, approve, find, edit, delete | Works | As expected | Passed | Workflows | None |
| Offers, promotions | Same | Works | As expected | Passed | `promotions.mjs` | None |
| Street food, restaurants, hotels, services | Same | Works | As expected | Passed | Workflows, features | None |
| Jobs | Pages, forms, applications | Works | As expected | Passed | Server tests, design, sweep | None |
| Local news | Own section | None exists | "What's Happening" on Home shows events, offers and announcements | Not a feature | Code | None |
| Admin | Roles, reports, announcements, access | Only the right role gets in | As expected | Passed | `admin.mjs`, server tests | None |
| Every list | Loading, empty, server failure | Says so | As expected | Passed | `features.mjs` | None |
| Photos | Upload to the real photo service | Stored | Not uploaded | Blocked | Would write to the live account | None |
| Voice search | In the Android app | Works or is not offered | **Always refused**: the app has no microphone permission | Passed after fix | Emulator: `not-allowed` | Button left out of the app |
| My Bookings, App Preferences | Open | Works | Shown as "Not yet available" | Known limit | `profile.mjs` | None (P2) |

## 4. Push notifications

An accepted message is not a delivered one, so they are separate rows.

| Test case | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- |
| Notification inside the app is created | One per person | As expected | Passed | Server tests |
| Firebase accepts the message | Message ID | `0:1798210635569058%767358df767358df` | Passed | Render log, 25 Dec 14:57:15 UTC |
| Real phone shows it, app running | In the notification tray | Shown | Passed | Motorola Edge 60 Pro, Android 17: the phone reported it in its tray at 14:57:17 UTC |
| Tapping it | Opens | Pressed at 14:57:27 UTC | Passed | Same phone. The log shows the tap, not the page it opened |
| Real phone, app closed | Shown | No evidence | Blocked | Needs the phone |
| Real phone, locked | Shown | No evidence | Blocked | Needs the phone |

The app was running for that message, but the log cannot tell "open" from "just in the background". Earlier the emulator showed simulated
messages in all three states, and a tap opened the right event.

**To finish:** install the signed app on the phone, then close the app by swiping it away, publish an event from another account, and photograph the notification. Repeat with the
phone locked. Tap each one and check that the event opens.

## 5. Android

| Test case | Expected | Actual | Status |
| --- | --- | --- | --- |
| Whole app test, 1080 x 2400 | 26 checks | 26 passed | Passed |
| Whole app test, 360 x 640 | 26 checks | 26 passed | Passed |
| 38 pages load, none too wide | None | None | Passed |
| Keyboard, Back, dialler, maps, share sheet | Work | Work | Passed |
| Connection lost, started without one, "Try again" | Explained, recovers | As expected | Passed |
| Still signed in after closing | Always | 90 of 91 restarts. The one loss did not come back in 55 further tries aimed at it | Failed once |
| Signed release app | Installs, opens the live site | Sign-in page shown on the emulator, no crash. The bundle itself was not installed | Passed |
| Target version | API 36 | 36, minimum 26 (Android 8) | Passed |
| Permissions | Only what is needed | Internet, network state, wake lock, notifications, Firebase receive | Passed |
| Debugging, plain http, backup in the release | Off | Off | Passed |
| Secrets inside the app or website | None | None found | Passed |
| Other real phones, Android 8 to 16 | Works | Not tested | Blocked |

## 6. Security, server and hosting

| Test case | Actual | Status |
| --- | --- | --- |
| Signed out, asking for members' or admin data on the live site | 401 | Passed |
| Request from another website | 403 | Passed |
| Browser protections (CSP, HSTS, no framing) | Present | Passed |
| Limits on sign-in, posting, contact numbers, search | Present, tested | Passed |
| Secrets in the repository or its history | None found | Passed |
| Text search made safe before it reaches the database | Yes | Passed |
| Server errors in Render since 24 December | None | Passed |
| Live speed, server awake | Page about 0.3 s; server check 0.48 s typical, 1.1 s slowest of 20 | Passed |
| Cold start | Not measured. The free Render plan can put the server to sleep, and the first visitor then waits. No uptime can be promised | Known limit |

No attack or load test was run against production.

## 7. Google Play checklist

| Item | State |
| --- | --- |
| Signed bundle | Ready: `android/app/build/outputs/bundle/release/app-release.aab`, signature verified. **Back up the key and its passwords** |
| Privacy policy address | `https://mana-self-chi.vercel.app/privacy` after deploy |
| Account deletion address | `https://mana-self-chi.vercel.app/delete-account` after deploy |
| Contact email | **Missing** |
| App access | Everything needs a sign-in, so give Google a test account and its password |
| Icon, 512 x 512 | Ready: `client/public/icon-512.png` |
| Feature graphic, 1024 x 500 | Ready: `mobile/play-store/feature-graphic.png` |
| Screenshots | Ready: 8 in `mobile/play-store/screenshots/`, 1080 x 1920, showing demo content |
| Target audience | 18 and over, as the privacy policy says |
| Content rating | Members publish and contact each other. No gambling, no purchases in the app |
| Ads | Businesses can publish advertisements inside the app, so expect to answer yes. The owner should confirm |
| Permission declarations | None of the restricted permissions are used |
| Testing track | A personal account made after 13 November 2023 needs 12 testers for 14 days in a row before going public |

**Data safety answers**

| Data | Collected | Why |
| --- | --- | --- |
| Name, email | Yes | Account |
| Gender | Yes | Account |
| Phone number, address | Only if added to a listing or application | Shown to members, or to the employer |
| Photos, posts, comments, reviews | Yes | Shown to members |
| Likes, saves, days of use | Yes | Running the app |
| Push address of the phone | If notifications are on | Notifications |
| Exact location, contacts, payments | No | |

Data is encrypted on its way, and people can have it deleted.

**Short description:** Tenali in one app: community, buy and sell, rentals, food, jobs, events.

**Full description:** ManaTenali brings Tenali together. Ask your neighbours, buy and sell, and find bikes, cars and homes for rent.
Discover street food, restaurants, hotels, local services and jobs. See what is on in town and the offers of local shops.
In English and Telugu. You deal with people directly: ManaTenali takes no bookings and no payments.

**Release notes, 1.4:** First release. Community, Buy & Sell, rentals, food, jobs, events and offers in Tenali, with notifications.

## 8. Smaller things left

| Level | Issue |
| --- | --- |
| P2 | My Bookings and App Preferences are only placeholders |
| P2 | The server does not record that someone accepted the terms |
| P2 | The release build is not shrunk (`minifyEnabled false`) |
| P2 | An uploaded photo that is never attached to anything stays in Cloudinary |
| P3 | Some texts still say "Mana Tenali" instead of "ManaTenali" |
| P3 | Website links open the browser, not the app |

## 9. What changed

- New: delete account, block people, privacy, terms and delete-account pages, `npm run aab`, optional `SUPPORT_EMAIL`
- Fixed: Community > Events crash, the microphone button in the app
- Removed: the temporary phone report used to trace push problems
- Tests: outdated expectations corrected, 11 page types and the new pages added, no test deleted except the one of the removed phone report

The database gets one new collection, for blocks. Nothing existing is changed.
