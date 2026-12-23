# ManaTenali pre-launch test report

24 December 2026. Tested: commit `32f68c1` (what is live) plus the fixes below, which are **not committed or deployed**.
Tests ran on a throwaway in-memory database with made-up accounts. Production was only read (health, public options,
response headers, deploy list). No real data was changed.

## 1. Executive summary

**Verdict: READY WITH KNOWN LIMITATIONS, once the fixes here are deployed and the rate-limit check in section 8 passes.**
The version live now shares one sign-in limit between unrelated visitors and can create duplicates.

| | |
| --- | --- |
| Member page addresses tested | 81, each at 8 widths (360, 375, 390, 430, 768, 1024, 1366, 1920) |
| Buttons pressed | 320 (275 different page and button pairs) |
| Links followed | 264 |
| Whole workflows | 15 of 15 pass |
| Problems found | 15 |
| Fixed and retested | 11 (one still needs its live check) |
| Left, documented | 4 |

## 2. Page by page

API means the page's own requests succeeded. Mobile means 360 to 430 px: nothing scrolls sideways, sticks out or is cut off.

| Page | UI | Functionality | API | Mobile | Status |
| --- | --- | --- | --- | --- | --- |
| Home (`/`) | PASS | PASS | PASS | PASS | PASS |
| Community feed (`/community`) | PASS | PASS | PASS | PASS | PASS |
| Create post (`/community/new`) | PASS | PASS | PASS | PASS | PASS |
| Post, comments (`/posts/:id`) | PASS | PASS | PASS | PASS | PASS |
| Person (`/people/:id`) | PASS | PASS | PASS | PASS | PASS |
| Buy & Sell (`/marketplace`) | PASS | PASS | PASS | PASS | PASS |
| Bike & car rentals (`/rentals, /bikes, /cars`) | PASS | PASS | PASS | PASS | PASS |
| Add rental (`/rentals/new`) | PASS | PASS | PASS | PASS | PASS |
| House rentals (`/houses`) | PASS | PASS | PASS | PASS | PASS |
| Listing forms (item, bike, car, home) (`/listings/new`) | PASS | PASS | PASS | PASS | PASS |
| Listing pages (all four) (`/listings/:id`) | PASS | PASS | PASS | PASS | PASS |
| Edit listing (`/listings/:id/edit`) | PASS | PASS | PASS | PASS | PASS |
| Street food (`/street-food`) | PASS | PASS | PASS | PASS | PASS |
| Restaurants (`/restaurants`) | PASS | PASS | PASS | PASS | PASS |
| Hotels (`/hotels`) | PASS | PASS | PASS | PASS | PASS |
| Services (`/services`) | PASS | PASS | PASS | PASS | PASS |
| Businesses (`/businesses`) | PASS | PASS | PASS | PASS | PASS |
| Place forms (five kinds) (`/places/new`) | PASS | PASS | PASS | PASS | PASS |
| Place and service pages, reviews (`/places/:id`) | PASS | PASS | PASS | PASS | PASS |
| Edit place (`/places/:id/edit`) | PASS | PASS | PASS | PASS | PASS |
| Events (`/events`) | PASS | PASS | PASS | PASS | PASS |
| Event form (`/events/new`) | PASS | PASS | PASS | PASS | PASS |
| Event page, edit (`/events/:id`) | PASS | PASS | PASS | PASS | PASS |
| Offers (`/offers`) | PASS | PASS | PASS | PASS | PASS |
| Offer form, page, edit (`/offers/new, /offers/:id`) | PASS | PASS | PASS | PASS | PASS |
| Advertisements and form (`/ads, /ads/new`) | PASS | PASS | PASS | PASS | PASS |
| Events & Promotions, create (`/promotions`) | PASS | PASS | PASS | PASS | PASS |
| Explore (`/explore`) | PASS | PASS | PASS | PASS | PASS |
| Search (`/search`) | PASS | PASS | PASS | PASS | PASS |
| Notifications (`/notifications`) | PASS | PASS | PASS | PASS | PASS |
| My Activity (`/activity`) | PASS | PASS | PASS | PASS | PASS |
| Submission status (`/submissions/:kind/:id`) | PASS | PASS | PASS | PASS | PASS |
| Profile (`/profile`) | PASS | PASS | PASS | PASS | PASS |
| Edit profile (`/profile/edit`) | PASS | PASS | PASS | PASS | PASS |
| Security (`/profile/security`) | PASS | PASS | PASS | PASS | PASS |
| Permissions (`/profile/permissions`) | PASS | PASS | PASS | PASS | PASS |
| Help, About, Photo credits (`/help, /about, /photo-credits`) | PASS | PASS | PASS | PASS | PASS |
| Not found (`/nope`) | PASS | PASS | PASS | PASS | PASS |
| Sign in, Register (`/login`, `/signup`) | PASS | PASS | PASS | PASS | PASS |
| Forgot / reset password | PASS | PASS in unit tests with a fake mailer | PASS | PASS | **Real email NOT TESTED** |
| Google sign-in | - | - | - | - | NOT TESTED: switched off in production |
| Admin, every page (`/admin/*`) | PASS | Main flows PASS; not every button pressed | PASS | PASS | PASS with that gap |

Workflows, each through the pages as separate people: item, bike, car, home, street food, restaurant, hotel, service,
business, event, offer and advertisement (add with photos, approve, find, open, edit, delete; all but offers and
advertisements also saved); community post (photos, like, comment, share, delete); service review; contacting a seller.
Photo uploads were answered by a stand-in for Cloudinary.

## 3. Buttons and interactions

Expected of every button: a visible effect. Each was pressed once from a freshly opened page. Buttons in a dialog or a
later form step are covered by the workflows, not listed here. The effect is what the browser recorded, so this shows a
button responds; whether the result is right is what the workflows check.

| Button | Page | Actual | Result |
| --- | --- | --- | --- |
| Like, 0 so far | `/` | the page changes (panel, step, state or list) | PASS |
| ManaTenali Tenali, Andhra Pradesh Change locality | `/` | the page changes (panel, step, state or list); toggle | PASS |
| Menu | `/` | the page changes (panel, step, state or list); toggle | PASS |
| Play slides | `/` | the page changes (panel, step, state or list) | PASS |
| Save Very long name without any end in sight for a | `/` | the page changes (panel, step, state or list); toggle | PASS |
| Search by voice | `/` | the page changes (panel, step, state or list) | PASS |
| Back | `/about` | the page changes (panel, step, state or list) | PASS |
| Back | `/activity` | the page changes (panel, step, state or list) | PASS |
| Manage Very long name without any end in sight for | `/activity` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/activity?tab=events` | the page changes (panel, step, state or list) | PASS |
| Manage Kite day | `/activity?tab=events` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/activity?tab=places` | the page changes (panel, step, state or list) | PASS |
| Manage Ravi Electricals | `/activity?tab=places` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/activity?tab=posts` | the page changes (panel, step, state or list) | PASS |
| Like, 1 so far | `/activity?tab=posts` | the page changes (panel, step, state or list) | PASS |
| Share | `/activity?tab=posts` | share sheet opens | PASS |
| Back | `/activity?tab=saved` | the page changes (panel, step, state or list) | PASS |
| Save Open Mic Night | `/activity?tab=saved` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/ads` | the page changes (panel, step, state or list) | PASS |
| Back | `/ads/new` | the page changes (panel, step, state or list) | PASS |
| Next: Dates | `/ads/new` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| All | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Back | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Filters | `/businesses` | the page changes (panel, step, state or list); toggle | PASS |
| Furniture | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Grocery | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Handloom & Bridal | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Mobiles & Repair | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Pharmacy | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Save Sri Venkateswara Silks | `/businesses` | the page changes (panel, step, state or list); toggle | PASS |
| Sports Goods | `/businesses` | the page changes (panel, step, state or list) | PASS |
| Add photos | `/community` | the page changes (panel, step, state or list) | PASS |
| All | `/community` | nothing: this choice is already on | PASS |
| Back | `/community` | the page changes (panel, step, state or list) | PASS |
| Events | `/community` | the page changes (panel, step, state or list) | PASS |
| Like, 0 so far | `/community` | the page changes (panel, step, state or list) | PASS |
| Questions | `/community` | the page changes (panel, step, state or list) | PASS |
| Recommendations | `/community` | the page changes (panel, step, state or list) | PASS |
| Share | `/community` | share sheet opens | PASS |
| Show more | `/community` | the page changes (panel, step, state or list) | PASS |
| Updates | `/community` | the page changes (panel, step, state or list) | PASS |
| Add Photos | `/community/new` | photo chooser opens | PASS |
| Back | `/community/new` | the page changes (panel, step, state or list) | PASS |
| All | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Any day | `/events` | the page changes (panel, step, state or list) | PASS |
| Back | `/events` | the page changes (panel, step, state or list) | PASS |
| Community | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Education | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Fairs & markets | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Festivals | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Filters | `/events` | the page changes (panel, step, state or list); toggle | PASS |
| Health | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Music & dance | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Next 7 days | `/events` | the page changes (panel, step, state or list) | PASS |
| Save Open Mic Night | `/events` | the page changes (panel, step, state or list) | PASS |
| Sports | `/events` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Today | `/events` | the page changes (panel, step, state or list) | PASS |
| Back | `/events/:id` | the page changes (panel, step, state or list) | PASS |
| Delete | `/events/:id` | the page changes (panel, step, state or list) | PASS |
| Report | `/events/:id` | the page changes (panel, step, state or list) | PASS |
| Save Open Mic Night | `/events/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Share | `/events/:id` | share sheet opens | PASS |
| Back | `/events/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Next: Date & Venue | `/events/:id/edit` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/events/new` | the page changes (panel, step, state or list) | PASS |
| Next: Date & Venue | `/events/new` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/explore` | the page changes (panel, step, state or list) | PASS |
| Back | `/help` | the page changes (panel, step, state or list) | PASS |
| All | `/hotels` | the page changes (panel, step, state or list) | PASS |
| Back | `/hotels` | the page changes (panel, step, state or list) | PASS |
| Filters | `/hotels` | the page changes (panel, step, state or list); toggle | PASS |
| Guest House | `/hotels` | the page changes (panel, step, state or list) | PASS |
| Hotel | `/hotels` | the page changes (panel, step, state or list) | PASS |
| Lodge | `/hotels` | the page changes (panel, step, state or list) | PASS |
| Save Hotel Mourya Grand | `/hotels` | the page changes (panel, step, state or list) | PASS |
| All | `/houses` | the page changes (panel, step, state or list) | PASS |
| Back | `/houses` | the page changes (panel, step, state or list) | PASS |
| Filters | `/houses` | the page changes (panel, step, state or list); toggle | PASS |
| Flat | `/houses` | the page changes (panel, step, state or list) | PASS |
| Hostel | `/houses` | the page changes (panel, step, state or list) | PASS |
| House | `/houses` | the page changes (panel, step, state or list) | PASS |
| Room | `/houses` | the page changes (panel, step, state or list) | PASS |
| Save Bright flat | `/houses` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Call Owner | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Chat on WhatsApp | `/listings/:id` | the page changes (panel, step, state or list); a new tab opens | PASS |
| Delete | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Mark as rented | `/listings/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Mark as sold | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Report | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Save | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Save Bright 2BHK Flat | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Saved | `/listings/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Share | `/listings/:id` | share sheet opens | PASS |
| Show phone number | `/listings/:id` | the page changes (panel, step, state or list) | PASS |
| Back | `/listings/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Next: Home Details | `/listings/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Next: Item Details | `/listings/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Next: Vehicle Info | `/listings/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Back | `/listings/new` | the page changes (panel, step, state or list) | PASS |
| Back | `/listings/new?type=bike` | the page changes (panel, step, state or list) | PASS |
| Next: Vehicle Info | `/listings/new?type=bike` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/listings/new?type=car` | the page changes (panel, step, state or list) | PASS |
| Next: Vehicle Info | `/listings/new?type=car` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/listings/new?type=house` | the page changes (panel, step, state or list) | PASS |
| Next: Home Details | `/listings/new?type=house` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/listings/new?type=product` | the page changes (panel, step, state or list) | PASS |
| Next: Item Details | `/listings/new?type=product` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| All | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| All Listings | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Appliances | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Back | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Electronics | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Filters | `/marketplace` | the page changes (panel, step, state or list); toggle | PASS |
| Furniture | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Latest | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Mobiles | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| More | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Nearby | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Save Very long name without any end in sight for a | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Show more | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| Vehicles | `/marketplace` | the page changes (panel, step, state or list) | PASS |
| All | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| All Listings | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Appliances | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Back | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Electronics | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Filters | `/marketplace?q=zzzz` | the page changes (panel, step, state or list); toggle | PASS |
| Furniture | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Latest | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Mobiles | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| More | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Nearby | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Remove “zzzz” | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Show everything | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Vehicles | `/marketplace?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| Back | `/nope` | the page changes (panel, step, state or list) | PASS |
| Back | `/notifications` | the page changes (panel, step, state or list) | PASS |
| Back | `/offers` | the page changes (panel, step, state or list) | PASS |
| Back | `/offers/:id` | the page changes (panel, step, state or list) | PASS |
| Delete | `/offers/:id` | the page changes (panel, step, state or list) | PASS |
| Report | `/offers/:id` | the page changes (panel, step, state or list) | PASS |
| Share | `/offers/:id` | share sheet opens | PASS |
| Back | `/offers/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Next: Price & Dates | `/offers/:id/edit` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/offers/new` | the page changes (panel, step, state or list) | PASS |
| Next: Price & Dates | `/offers/new` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/people/:id` | the page changes (panel, step, state or list) | PASS |
| Like, 0 so far | `/people/:id` | the page changes (panel, step, state or list) | PASS |
| Report | `/people/:id` | the page changes (panel, step, state or list) | PASS |
| Save Bright 2BHK Flat | `/people/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Share | `/people/:id` | share sheet opens | PASS |
| Back | `/photo-credits` | the page changes (panel, step, state or list) | PASS |
| Back | `/places/:id` | the page changes (panel, step, state or list) | PASS |
| Delete | `/places/:id` | the page changes (panel, step, state or list) | PASS |
| Like Lens and Light Studio, 1 so far | `/places/:id` | the page changes (panel, step, state or list) | PASS |
| Like Srinivas Electricals, 0 so far | `/places/:id` | the page changes (panel, step, state or list) | PASS |
| More | `/places/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Report | `/places/:id` | the page changes (panel, step, state or list) | PASS |
| Save Babai Tiffins | `/places/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Save Hotel Mourya Grand | `/places/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Save Sri Venkateswara Silks | `/places/:id` | the page changes (panel, step, state or list); toggle | PASS |
| Share | `/places/:id` | share sheet opens | PASS |
| Write a review | `/places/:id` | the page changes (panel, step, state or list) | PASS |
| Back | `/places/:id/edit` | the page changes (panel, step, state or list) | PASS |
| Next: Location | `/places/:id/edit` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/places/new` | the page changes (panel, step, state or list) | PASS |
| Back | `/places/new?type=business` | the page changes (panel, step, state or list) | PASS |
| Next: Location | `/places/new?type=business` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/places/new?type=hotel` | the page changes (panel, step, state or list) | PASS |
| Next: Rooms & Prices | `/places/new?type=hotel` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/places/new?type=restaurant` | the page changes (panel, step, state or list) | PASS |
| Next: Food & Prices | `/places/new?type=restaurant` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/places/new?type=service` | the page changes (panel, step, state or list) | PASS |
| Next: Location | `/places/new?type=service` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/places/new?type=street-food` | the page changes (panel, step, state or list) | PASS |
| Next: Food & Prices | `/places/new?type=street-food` | cursor moves to the field; the page changes (panel, step, state or list) | PASS |
| Back | `/posts/:id` | the page changes (panel, step, state or list) | PASS |
| Delete | `/posts/:id` | the page changes (panel, step, state or list) | PASS |
| Like, 0 so far | `/posts/:id` | the page changes (panel, step, state or list) | PASS |
| Like, 1 so far | `/posts/:id` | the page changes (panel, step, state or list) | PASS |
| Report | `/posts/:id` | the page changes (panel, step, state or list) | PASS |
| Send | `/posts/:id` | cursor moves to the field | PASS |
| Share | `/posts/:id` | share sheet opens | PASS |
| Back | `/profile` | the page changes (panel, step, state or list) | PASS |
| Change photo | `/profile` | photo chooser opens | PASS |
| Sign Out | `/profile` | the page changes (panel, step, state or list); toggle | PASS |
| Sign Out on All Devices | `/profile` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/profile/edit` | the page changes (panel, step, state or list) | PASS |
| Change photo | `/profile/edit` | photo chooser opens | PASS |
| Save | `/profile/edit` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/profile/permissions` | the page changes (panel, step, state or list) | PASS |
| Back | `/profile/security` | the page changes (panel, step, state or list) | PASS |
| Change password | `/profile/security` | the page changes (panel, step, state or list); toggle | PASS |
| Sign out here | `/profile/security` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/promotions` | the page changes (panel, step, state or list) | PASS |
| Save Open Mic Night | `/promotions` | the page changes (panel, step, state or list); toggle | PASS |
| Back | `/promotions/new` | the page changes (panel, step, state or list) | PASS |
| All | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/rentals` | the page changes (panel, step, state or list) | PASS |
| Bicycle | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Daily | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Electric bike | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Filters | `/rentals` | the page changes (panel, step, state or list); toggle | PASS |
| Hatchback | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Hourly | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| MUV | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Monthly | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Motorcycle | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| SUV | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Save Suzuki Swift | `/rentals` | the page changes (panel, step, state or list); toggle | PASS |
| Scooter | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Sedan | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Weekly | `/rentals` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/rentals/new` | the page changes (panel, step, state or list) | PASS |
| All | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/rentals?type=bike` | the page changes (panel, step, state or list) | PASS |
| Bicycle | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Daily | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Electric | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Filters | `/rentals?type=bike` | the page changes (panel, step, state or list); toggle | PASS |
| Hourly | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Monthly | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Motorcycle | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Save Honda Activa 6G | `/rentals?type=bike` | the page changes (panel, step, state or list) | PASS |
| Scooter | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Weekly | `/rentals?type=bike` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| All | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Back | `/rentals?type=car` | the page changes (panel, step, state or list) | PASS |
| Daily | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Electric | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Filters | `/rentals?type=car` | the page changes (panel, step, state or list); toggle | PASS |
| Hatchback | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Hourly | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| MUV | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Monthly | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| SUV | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Save Suzuki Swift | `/rentals?type=car` | the page changes (panel, step, state or list); toggle | PASS |
| Sedan | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| Weekly | `/rentals?type=car` | the page changes (panel, step, state or list); the strip scrolls | PASS |
| All | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Andhra Dining | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Back | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Bakery | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Filters | `/restaurants` | the page changes (panel, step, state or list); toggle | PASS |
| Multi-cuisine | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Save Sai Andhra Spice | `/restaurants` | the page changes (panel, step, state or list); toggle | PASS |
| Tiffin Centre | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Vegetarian | `/restaurants` | the page changes (panel, step, state or list) | PASS |
| Back | `/search` | the page changes (panel, step, state or list) | PASS |
| Back | `/search?q=biryani` | the page changes (panel, step, state or list) | PASS |
| Save Sai Andhra Spice | `/search?q=biryani` | the page changes (panel, step, state or list) | PASS |
| Back | `/search?q=zzzz` | the page changes (panel, step, state or list) | PASS |
| AC & Plumbing | `/services` | the page changes (panel, step, state or list) | PASS |
| All | `/services` | the page changes (panel, step, state or list) | PASS |
| Back | `/services` | the page changes (panel, step, state or list) | PASS |
| Electrician | `/services` | the page changes (panel, step, state or list) | PASS |
| Filters | `/services` | the page changes (panel, step, state or list); toggle | PASS |
| House Cleaning | `/services` | the page changes (panel, step, state or list) | PASS |
| Like Lens and Light Studio, 0 so far | `/services` | the page changes (panel, step, state or list) | PASS |
| Mechanic | `/services` | the page changes (panel, step, state or list) | PASS |
| Photographer | `/services` | the page changes (panel, step, state or list) | PASS |
| Plumber | `/services` | the page changes (panel, step, state or list) | PASS |
| Tutor | `/services` | the page changes (panel, step, state or list) | PASS |
| All | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Back | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Chaat | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Filters | `/street-food` | the page changes (panel, step, state or list); toggle | PASS |
| Juices | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Save Babai Tiffins | `/street-food` | the page changes (panel, step, state or list); toggle | PASS |
| Snacks | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Street Food | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Tiffins | `/street-food` | the page changes (panel, step, state or list) | PASS |
| Back | `/submissions/listing/:id` | the page changes (panel, step, state or list) | PASS |
| Back | `/submissions/place/:id` | the page changes (panel, step, state or list) | PASS |

## 4. Problems found and fixed

| Problem | Cause | Files | Fix | Retest |
| --- | --- | --- | --- | --- |
| **All visitors share a few rate limits in production.** 100 sign-ins per 15 minutes per bucket, so a launch crowd could be locked out | Render's internal 10.x addresses were counted as the visitor | `server/src/middleware/trustProxies.js` (new), `app.js` | Private addresses no longer use up `TRUST_PROXY` | Unit tests PASS. **Live: NOT TESTED until deployed** |
| **Two quick presses created two** items, places, events, offers and posts | The form only noticed it was busy after redrawing | `useAuth.js`, `Wizard.jsx` | Second press is ignored until the first is answered | PASS, all 12 kinds and posts |
| Likes, saves, deletes, profile changes and search had no limit per member | Never added | `rateLimits.js`, `app.js`, `search.routes.js` | 300 changes and 200 searches per 15 minutes, answered with 429 | PASS |
| Grey and red text too faint on nearly every page (3.79 to 4.34; the project requires 4.5) | The palette change of 23 December | `index.css` | Grey `#718074` to `#647167`, red `#d94343` to `#cf3a3a` | PASS, every page |
| "Send" on an empty comment did nothing | No answer to an empty box | `Comments.jsx` | Puts the cursor in the box | PASS |
| Price and "popular" sorting read every match | No index | `listing.model.js`, `post.model.js` | Three indexes | PASS |
| The website's security policy allowed an address it does not use | Left over | `client/vercel.json` | Removed | PASS |
| Help, About, credits, submission and profile pages answered 404 when the API server hosts the site (not on Vercel) | Missing from its list | `pages.js` | Added | PASS |
| `eslint .` failed with 8,519 problems, none in the app | It read generated folders | `eslint.config.js` | Ignored | PASS |
| 7 to 13 client tests and three browser suites failed | Tests older than the design, or not waiting | test files | Brought up to date | PASS |
| `DEPLOY.md` and `render.yaml` were out of date | - | both | Corrected | - |

### Left as they are

1. **The free Render plan sleeps after 15 minutes.** The first visitor then waits about 20 seconds (20.3 s measured).
2. A post cannot be edited, only deleted. That feature does not exist.
3. The item form says "Submit for review", though items go live at once.
4. `server/src/modules/listings/browse.test.js` (not in git) has 2 failing checks: a "who it suits" filter and a photo
   count on cards. The app has neither. The file looks left over from earlier work, so it was not changed.

## 5. Performance

20,000 records in each collection, in-memory MongoDB, 21 shown:

| Query | Before | After |
| --- | --- | --- |
| Items, cheapest first | 4,000 read, 10.1 ms | 21 read, 2.0 ms |
| Posts, popular | 10,800 read, 21.8 ms | 42 read, 2.1 ms |
| Items, dearest first | 4,000 read, 10.1 ms | Index added after the measurement; not measured again |

Places by price also reads every match (6,667 read, 19.4 ms), left because one town has few hotels. API answers on
sample data: Home 58 ms, others 11 to 29 ms (medians, local). Scripts: vendor 351 kB (109 kB compressed); the admin
pages load separately. API answers are marked private, so no shared cache keeps personal data. No load test was run.

## 6. Security

| Check | Result |
| --- | --- |
| Visitors get 401 on 37 private or changing addresses | PASS |
| Another member cannot change or delete someone's listing, place, event or promotion | PASS |
| Requests from another website are refused (403) | PASS |
| Bad input, database operators, broken JSON, oversize bodies | PASS (400 / 413, no server details) |
| Script typed into a comment stays text | PASS |
| Session cookie unreadable to scripts; `__Host-`, Secure in production | PASS |
| Members kept out of admin; limited roles stay limited | PASS |
| Known holes in production packages (`npm audit`) | 0 |
| Database, Brevo, Google or Cloudinary secrets, `.env` files in git history | None found by pattern search |
| Secrets or localhost API addresses in the build | None |
| Email addresses are confirmed at sign-up | No, not built |

## 7. Automated tests

| Suite | Passed | Failed |
| --- | --- | --- |
| Server (unit and API) | 379 | 2 (the leftover file above) |
| Client | 183 | 0 |
| `launch` journeys / buttons / links / widths (new) | 136 / 321 / 264 / 648 | 0 |
| `features` | 326 | 0 |
| `home` | 380 | 0 |
| `promotions` | 44 | 0 |
| `profile` | 32 | 0 |
| `admin` | 18 | 0 |
| `site` | 19 | 0 |
| `design`, every member and admin page | all pages | 0 |
| Lint, production build | PASS | - |
| Build from a clean clone | PASS (on `aeeb846` plus the fixes, before the last two live commits) | - |

Run again: `npm run build`, then `node e2e/launch.mjs journeys` (or `press`, `links`, `sweep`). Screenshots:
`e2e/output/launch/`. The repository's puppeteer setup was used, so Playwright was not added.

## 8. Final assessment

| Area | |
| --- | --- |
| Member features, phone to desktop | PASS |
| API access and errors | PASS |
| Fair rate limits in production | **FAIL now**; fixed in code, live check needed |
| Real photo upload, real reset email, Android app | NOT TESTED |
| Google sign-in | NOT TESTED, switched off |

**Before launch**

1. Commit and push the fixes, including the new file `server/src/middleware/trustProxies.js`.
2. In Render set `TRUST_PROXY` to `2`.
3. Check it: open the live site twice from one connection. `pk` in the `Ratelimit-Policy` header of `/api/v1/auth/me`
   must stay the same, and must differ from another connection's. Before the fix it changes on every request.
4. On the live site, upload one photo and ask for one password reset email.
5. Consider a paid Render plan, so the first visitor does not wait.
