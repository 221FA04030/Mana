# Mana's design system

One product, one design. Every page uses the same tokens and the same components. Layouts may differ with what a
page is for; the brand, type, colour, spacing, controls and behaviour may not.

The look comes from `Docs/home_page_refrence.png`: a light green ground (`page`), a header that fades into it with leaves
and a pale landmark behind, white cards, green line icons, Plus Jakarta Sans, and the round MT mark with `ManaTenali`.

Home follows `manatenali_homepage_Refrence.png`: header, hero, Quick Services, Community, Street Food Near You (a `Rail` of `StallCard`s), then Buy & Sell, Bike & Car Rentals,
House Rentals, Food & Restaurants (a `Rail` too) and Events, the others each a `TileGrid`: rentals, two to a row on phones, are the list's own `GridCard`s, the rest are the tiles in `FeatureCards.jsx`; What's Happening and local
businesses come last. The top of Home is one carousel, `HeroCarousel`: running promotions,
offers and events, else the admins' Places (`SightSlide`: a photo with a pin, its name and the town, no link) under the heading
Beautiful Places in Tenali, else nothing. Every section from Community on has a white icon in a green circle beside its title (`Section`). Its
pictures are in `client/public/images/home` and are shown through `HomePicture`. They are decoration: one stands in for a
missing photo only when the item's own words name it (`features/home/happenings.js`), and nothing is ever made up.

## Tokens

All in `client/src/styles/index.css`. Nothing else decides a colour, size, corner, shadow or timing.

| What                                | Use                                                                                                                                                                                          |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in pages only                  | `text-welcome` (22 to 28 with the screen) heading, `text-input` (16) fields and buttons, `h-control-lg` (52), the `leaf` colours, `sky`, `dew`, `bark`, `shadow-leaf` and the `auth-*` sizes |
| Page heading                        | `text-headline` (20), through `PageHeading`                                                                                                                                                  |
| Section heading, dialog title       | `text-title` (17), through `SectionHeading`                                                                                                                                                  |
| Banner and offer titles, the brand  | `text-lead` (15)                                                                                                                                                                             |
| What people wrote or type           | `text-reading` (14)                                                                                                                                                                          |
| Buttons, labels, card titles, facts | `text-body` (13)                                                                                                                                                                             |
| Hints, errors, times                | `text-small` (12)                                                                                                                                                                            |
| Card small print, navigation labels | `text-caption` (11)                                                                                                                                                                          |
| Badges, a card's kind               | `text-micro` (10)                                                                                                                                                                            |
| Main action, links, prices          | `brand-green`; on a tint, `brand-green-dark` or `-deep`                                                                                                                                      |
| Errors, deleting, saved hearts      | `coral-red`; on a coral tint, `coral-deep`                                                                                                                                                   |
| Text                                | `ink`, `ink-muted`                                                                                                                                                                           |
| Corners                             | `rounded-card` (16), `rounded-control` (12), `rounded-full` for buttons and badges; `rounded-panel` (24) for Home's hero and banner                                                          |
| Depth                               | `shadow-card`, on cards; `shadow-float`, on the floating navigation only                                                                                                                     |
| Widths                              | `max-w-page`, `max-w-reading`, `max-w-form`, `max-w-narrow`                                                                                                                                  |
| Spacing                             | 16 page margin and between parts of a page, 12 between cards and fields, 8 between buttons                                                                                                   |
| Breakpoints                         | `xs` 375, `sm` 640, `md` 768, `lg` 1024 (on Home and Search, navigation moves from the floating bar to the header)                                                                           |
| Motion                              | 150ms on state changes; cards rise once as a list arrives. Only Home's hero moves by itself: it has a pause button, and starts paused under reduced motion                                   |

## Components

In `client/src/components`. Use these; do not redraw them on a page.

| Need                                     | Component                                                                                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Page frame, item page, written text      | `Page`, `DetailLayout`, `Description`                                                                                            |
| Headings; the top of a page              | `PageHeading`, `SectionHeading`; `PageTop` (Back arrow and title)                                                                |
| Any button or link that looks like one   | `Button` (`primary`, `quiet`, `chosen`, `soft`, `danger`, `text`, `bright` on a photo; `sm`, `md`, `lg`; `isBusy`)               |
| A link in text                           | `TextLink`                                                                                                                       |
| Forms                                    | `Form`, `Field`, `Select`, `TextArea`, `CheckGroup`, `LocalitySelect`, `PasswordField`, `PhotoPicker`, `Switch`, `FormError`     |
| Cards                                    | `ContentCard` or the kind's own card; `CardLink` and `cardClass` for a new kind                                                  |
| Category links                           | `IconLinkCard`, `IconTile`                                                                                                       |
| Badge, rating, one-line message          | `Badge`, `Rating`, `Notice`                                                                                                      |
| Who someone is, beside their name        | `RoleBadge` (Member, Creator, Admin…), or `Author` with `isPoster` for "Posted by Creator". Looks are in `config/publicRoles.js` |
| Sideways row of cards on Home            | `Rail`, moved only by the person; the next card always shows                                                                     |
| Top of a feature's page or form          | `FeatureHead`: the way back, title, one line and a small photo; the main action is `PostButton`, beside the search               |
| Way back, on every page but Home         | `BackButton`, inside `PageTop` and `FeatureHead`: the previous page, or Home                                                     |
| Something sent in, and where it stands   | `SuccessScreen` and `Timeline` on `/submissions/:kind/:id`; forms get there with `afterSaving`                                   |
| A post just published                    | `PostShared`: its status card; `Tick` is the green tick                                                                          |
| How a change went                        | `Toaster`, shown by itself: give `useAction` or `useAdminAction` a `done`                                                        |
| Menu                                     | `MenuDrawer`; its parts are in `navItems.js`                                                                                     |
| Search, filters, order                   | `Filters` (search box, filter dialog, chosen filters), `ListHead`                                                                |
| One choice from a row                    | `Chips` (`pill` or `tile`), `LineTabs` between pages (`TypeTabs` in the admin)                                                   |
| Sideways row of what stands out          | `PickRail`; it is simply not there when it has nothing to show                                                                   |
| An item's main facts                     | `SpecTiles`, then `Facts`; parts of the page are `Part`                                                                          |
| An item's photos; no photo               | `Gallery`; `NoPhoto`, which is plainly a sign and never a stock picture                                                          |
| Loading, empty page, empty part, failure | `Skeleton`, `Spinner`, `StateCard`, `EmptyNote`, `LoadError`                                                                     |
| Card columns                             | `CARD_GRID`, `WIDE_GRID`, `COMPACT_GRID`                                                                                         |
| Changing or deleting one's own           | `EditButton` beside `DeleteButton`, which asks first; `useDelete` for anything published                                         |
| Icons                                    | `Icon` only (Material Symbols). No typed symbols                                                                                 |

The sign-in, sign-up and password pages stand outside the main layout (`AuthLayout`) and use one size up:
`<PageHeading size="lg">`, `AuthInput`, `<Button variant="leaf" size="xl">`. Nothing else does, but for the name on a service provider's page. They carry the ManaTenali
brand (`AuthBranding`) and artwork in layers (`AuthBackground`, files in `client/src/assets/auth`): sky, leaves, clock tower
and trees, a white wave, and the town along the foot. The artwork is decoration, sized from the screen by the `auth-*`
utilities, and never covers the form. The 👋 in the heading is the one emoji.

Nothing is booked or paid on ManaTenali. Pages for bikes, cars and hotels say so and lead to a phone number; never add a
button that looks as if it books.

The shared header is only on Home and Search: their routes ask for it with `handle: { top: 'site' }`. Every other page,
and every new one, starts with its own heading and back arrow, and has the floating bar on wide screens too. `'bleed'` is
for a page whose own picture reaches the top edge of the screen.

Rentals (`/rentals`, drawn from `rental_refrence_image.png`) has `RentalHero` as its top, then the search beside Post
Vehicle, and exactly two categories, Bikes and Cars. Its parts are in `RentalParts.jsx`. The kind of vehicle and the rental duration are in the filters, not in chips. Only free vehicles show unless the Availability
filter asks for booked ones, and a card shows only facts its owner gave.

Every other feature's list follows Buy & Sell: `FeatureHead`, a round search with the page's main button always beside it
in the same row, `compact` chips, a round order, then `GridCard` in a `COMPACT_GRID` (its look is that of Rentals, `rental_refrence_image.png`): two to a row on phones, three from `md`, four from `lg`. The photo is on top under the heart, then name, price and badge, at most two facts, place and time. Local Services (`ProviderCard`, `local_service_card_reference.png`), Events and Jobs (`isWide`) stand one to a row on phones, in a `WIDE_GRID`. Each feature's card only says which facts go in; Search, Saved and a person's page use the same cards through `ContentCard`. An item's page is `PageTop`
with `ItemActions`, a `hasDots` gallery and the cards of `DetailCards`: `Highlights`, `MapCard`, `FactGrid`, `IconGrid`.
These cards are `panelClass`. What nobody gave is left out: owners of homes are not asked for bathrooms, area or amenities,
and opening hours are free text, so no card says open or closed.
A sideways row (`PickRail`) shows its list's own card, upright; only services have a smaller one (`ServiceRow`). Community has the
same top as the other lists. No heading has a bar or an icon of its own in front of it but Home's sections and `PickRail`.
Category icons are green (`IconLinkCard`), a `StateCard` is a white card with its icon in a green circle, and a page of text
stands in `Panel`s.
Every form that adds something is a `Wizard` of three or four steps, each a `StepCard`, its labels through `AskLabel`.

A service provider's page (`features/providers`, drawn from `Docs/service_refrence_image.png`) is a `'bleed'` page that only
the place itself can tell apart, so `Layout` asks `useIsProviderPage`. Its top is `ProviderBackdrop`, with leaves cut from the
reference, the `meadow` colours and `rounded-portrait`. The `call` button size, `dangerText`, the floating round buttons
(`isFloating`) and `<PageHeading size="lg">` are for this page. `Stars`, `RatingCount` and `StarPicker` show and take ratings;
stars are `warning`, never text. On providers a heart is a like, so saving is a bookmark. Ratings, likes and the Top rated label
come from the API alone, and a provider nobody has reviewed says "No reviews yet".

One primary button per view. A submit button is `lg`. A new variant goes into the component, never onto a page.

Profile and its pages (`features/account`, drawn from `Docs/profile_page_Refrence.png`) use the reference's own palette:
`AccountFrame` marks the page with `data-palette="profile"`, and `index.css` puts other values in place of the tokens of
the same names, so shared components follow without variants. Muted text keeps its usual colour, because the
reference's is too faint for small print. Profile is built from `ProfileSection`, `ActivityCard`, `RowGroup` and `Row`
(`features/account/parts.jsx`). A card or row for something that does not exist yet has no `to`: it says "Not yet" and is
not a link. `outline`, `dangerSoft` and `onPhoto` buttons are for this page.

## Dark theme

Light, Dark or System Default is chosen in Profile > Settings > Appearance and kept on the device (`lib/theme.js`).
`public/theme.js` puts it on `<html data-theme>` before the first paint, so the wrong theme never flashes.

- The dark theme is the same tokens with other values, in `:root[data-theme='dark']` in `index.css`. A page that uses
  tokens is dark by itself: do not write `dark:` for a colour. `dark:` is for a picture drawn on white, or a ground
  whose depth has to turn round.
- `surface` is a ground, never the colour of words. Words on green, red or a photo are `text-on-color`, on lime
  `text-on-lime`. What darkens a photo or the page behind a dialog is `scrim`.
- A few names (`brand-green`, `leaf`, `coral-red`) hold a lighter value for words than for grounds in the dark, so
  `bg-brand-green` and `text-brand-green` are both readable.
- A new colour token needs a dark value too.

## Words

English or Telugu is chosen in Profile > Settings > Language and kept on the device. No page writes its own words: they
are in `client/src/i18n/en/*.json` and `te/*.json`, one file per part of the app, and `t('events.addAnEvent')` reads them.

- Add a word to both files under the same key. A missing Telugu word falls back to English. `i18n.test.js` fails on a
  key that is missing, has other `{placeholders}`, or is in one language only.
- Never build a sentence from pieces: use `{placeholders}`, and `counted` for one or many. Do not put a Telugu ending
  on a date or a name.
- Words made when a file loads would stay in the first language. Lists in `config` use `words`, `withWords` or a getter.
- What the server says goes through `fromServer` (`te/server.json`), a locality through `localityName`, dates and
  numbers through `lib/format.js`. What is sent to the server or to maps stays English, and what people wrote is shown
  as they wrote it.
- Telugu is set in Anek Telugu, with a little more line height. Its words are often longer: check at 320.

## Admin pages

`/admin` uses the same tokens and components in a frame of its own (`features/admin/AdminLayout.jsx`): a forest menu,
a top bar with search, and pages up to `max-w-admin` wide. Its building blocks are in `features/admin/ui`:

- `AdminHead` for the title and main action, `Panel` for every block, `MetricCard` for one number (`text-figure`).
- `DataTable` for lists: a table from `lg`, one card per row below it. Never a table that scrolls sideways on a phone.
- `FilterBar` and `Pager`, whose state is in the address; `ConfirmDialog` before anything with consequences.
- `TimeChart` and `BarList`. One series is brand green; the second and third are `chart-2` and `chart-3`, always in that
  order, with a legend. Unknown days are a gap, never zero, and every chart has its numbers as a table.

## Checks

- `npm test -w client` includes `src/app/design.test.js`: no one-off sizes, raw colours or redrawn components.
- `npm run test:profile` presses everything on Profile and photographs it at nine widths, on the built site.
- `npm run test:design` opens every route at 320, 390, 768 and 1280 and measures it: type, font, colour, contrast,
  corners, field heights, headings, header and navigation, sideways scrolling. Look at `e2e/output/design/` too: it
  cannot judge spacing or balance. A new route must be added there.

## Jobs and Street Food

Two features of their own, made only of the shared parts above. Jobs (`features/jobs`, `config/jobs.js`) lists `JobCard`s one to a row on phones, like Events; Street Food (`features/streetfood`, `config/streetFood.js`) lists `StallCard`s two to a row, like Restaurants. Applying opens a `Dialog` that is a sheet on phones. Who applied is at `/jobs/:id/applications`, for the person who posted the job only. A missing logo or photo is `NoPhoto` with the category's icon, never a stock picture.
