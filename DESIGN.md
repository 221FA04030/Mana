# Mana's design system

One product, one design. Every page uses the same tokens and the same components. Layouts may differ with what a
page is for; the brand, type, colour, spacing, controls and behaviour may not.

A deep green (`forest`) header on every page, warm white (`cream`) pages with white cards, lime for what is chosen or
pressed on green, Plus Jakarta Sans, green actions on white, tinted icon tiles, softly rounded bordered cards.

Home opens on green: `bg-doorstep` (forest, soft light, a faint muggu) under its categories, banner and photo cards, then a
cream sheet with what people published. Only Home has this ground.

## Tokens

All in `client/src/styles/index.css`. Nothing else decides a colour, size, corner, shadow or timing.

| What                                | Use                                                                                                                                                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in pages only                  | `text-welcome` (22 to 28 with the screen) heading (also the words on Home's Discover banner), `text-input` (16) fields and buttons, `h-control-lg` (52), the `leaf` colours, `sky`, `dew`, `bark`, `shadow-leaf` and the `auth-*` sizes |
| Page heading                        | `text-headline` (20), through `PageHeading`                                                                                                                                                                                             |
| Section heading, dialog title       | `text-title` (17), through `SectionHeading`                                                                                                                                                                                             |
| Banner and offer titles, the brand  | `text-lead` (15)                                                                                                                                                                                                                        |
| What people wrote or type           | `text-reading` (14)                                                                                                                                                                                                                     |
| Buttons, labels, card titles, facts | `text-body` (13)                                                                                                                                                                                                                        |
| Hints, errors, times                | `text-small` (12)                                                                                                                                                                                                                       |
| Card small print, navigation labels | `text-caption` (11)                                                                                                                                                                                                                     |
| Badges, a card's kind               | `text-micro` (10)                                                                                                                                                                                                                       |
| Main action, links, prices          | `brand-green`; on a tint, `brand-green-dark` or `-deep`                                                                                                                                                                                 |
| Errors, deleting, saved hearts      | `coral-red`; on a coral tint, `coral-deep`                                                                                                                                                                                              |
| On green: chosen, buttons           | `lime-banner` with `forest` text; words are `surface`, lesser ones `mint-top`. Put `on-forest` on the ground, for the focus ring                                                                                                        |
| Text                                | `ink`, `ink-muted`                                                                                                                                                                                                                      |
| Corners                             | `rounded-card` (16), `rounded-control` (12), `rounded-full` for buttons and badges                                                                                                                                                      |
| Depth                               | `shadow-card`, on cards; `shadow-float`, on the floating navigation only                                                                                                                                                                |
| Widths                              | `max-w-page`, `max-w-reading`, `max-w-form`, `max-w-narrow`                                                                                                                                                                             |
| Spacing                             | 16 page margin and between parts of a page, 12 between cards and fields, 8 between buttons                                                                                                                                              |
| Breakpoints                         | `xs` 375, `sm` 640, `md` 768, `lg` 1024 (navigation moves from the floating bar to the header)                                                                                                                                          |
| Motion                              | 150ms on state changes; cards rise once as a list arrives. Only Home's hero moves by itself: it has a pause button, and starts paused under reduced motion                                                                              |

## Components

In `client/src/components`. Use these; do not redraw them on a page.

| Need                                     | Component                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Page frame, item page, written text      | `Page`, `DetailLayout`, `Description`                                                                              |
| Headings; heading with an action         | `PageHeading`, `SectionHeading`; `PageTop`                                                                         |
| Any button or link that looks like one   | `Button` (`primary`, `quiet`, `chosen`, `soft`, `danger`, `text`, and `lime` on green; `sm`, `md`, `lg`; `isBusy`) |
| A link in text                           | `TextLink`                                                                                                         |
| Forms                                    | `Form`, `Field`, `Select`, `TextArea`, `LocalitySelect`, `PasswordField`, `PhotoPicker`, `FormError`               |
| Cards                                    | `ContentCard` or the kind's own card; `CardLink` and `cardClass` for a new kind                                    |
| Category links                           | `IconLinkCard`, `IconTile`                                                                                         |
| Badge, rating, one-line message          | `Badge`, `Rating`, `Notice`                                                                                        |
| Home's wide banners                      | `bannerFrame`, `bannerWords` (`home/components/banner.js`): a photo coming out of the green                        |
| Sideways row of cards on Home            | `Rail`, moved only by the person; the next card always shows                                                       |
| Tabs, filters                            | `TypeTabs` (`tabClass`), `Filters`                                                                                 |
| Loading, empty page, empty part, failure | `Skeleton`, `Spinner`, `StateCard`, `EmptyNote`, `LoadError`                                                       |
| Card columns                             | `CARD_GRID`, `WIDE_GRID`, `COMPACT_GRID`                                                                           |
| Icons                                    | `Icon` only (Material Symbols). No typed symbols                                                                   |

The sign-in, sign-up and password pages stand outside the main layout (`AuthLayout`) and use one size up:
`<PageHeading size="lg">`, `AuthInput`, `<Button variant="leaf" size="xl">`. Nothing else does. They carry the ManaTenali
brand (`AuthBranding`) and artwork in layers (`AuthBackground`, files in `client/src/assets/auth`): sky, leaves, clock tower
and trees, a white wave, and the town along the foot. The artwork is decoration, sized from the screen by the `auth-*`
utilities, and never covers the form. The 👋 in the heading is the one emoji.

One primary button per view. A submit button is `lg`. A new variant goes into the component, never onto a page.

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
- `npm run test:design` opens every route at 320, 390, 768 and 1280 and measures it: type, font, colour, contrast,
  corners, field heights, headings, header and navigation, sideways scrolling. Look at `e2e/output/design/` too: it
  cannot judge spacing or balance. A new route must be added there.
