/**
 * A fuller town for trying the site by hand: enough to fill every category, filter and page through.
 * Only sampleServer.js loads it, on top of sampleData.js. All names are invented and nothing can be dialled.
 */
import { hashPassword } from '../src/modules/auth/password.js';
import { Event } from '../src/modules/events/event.model.js';
import { Favourite } from '../src/modules/favourites/favourite.model.js';
import { Job, MONTHS_PAY } from '../src/modules/jobs/job.model.js';
import { Bike, Car, House, Product } from '../src/modules/listings/listing.model.js';
import { Notification } from '../src/modules/notifications/notification.model.js';
import { Place } from '../src/modules/places/place.model.js';
import { Comment } from '../src/modules/posts/comment.model.js';
import { Post } from '../src/modules/posts/post.model.js';
import { PostLike } from '../src/modules/posts/postLike.model.js';
import { Promotion } from '../src/modules/promotions/promotion.model.js';
import { StreetFoodListing } from '../src/modules/streetfood/streetFood.model.js';
import { User } from '../src/modules/users/user.model.js';
import { DAY, HOUR, PHONE, tenaliHour } from './sampleData.js';

/** An ordinary account with listings, saved items and news; see README. */
export const SAMPLE_USER = { email: 'user@sample.invalid', password: 'sample-user' };

const [MORRISPET, CHENCHUPET, KOTHAPET, NAZIRPET, GANDHI, BOSE] = [
  'Morrispet',
  'Chenchupet',
  'Kothapet',
  'Nazirpet',
  'Gandhi Chowk',
  'Bose Road',
];

const PEOPLE = ['Sravani Devi', 'Kiran Varma', 'Padma Latha', 'Suresh Naidu', 'Farhana Begum', 'Joseph Raju'];

/** [text, locality, comments] */
const POSTS = [
  [
    'Water supply will be off tomorrow morning in our lane. Fill your drums tonight.',
    NAZIRPET,
    ['Thanks for telling us!', 'Until what time?'],
  ],
  [
    'Lost: a brown wallet near the railway station, with a college ID inside. Please comment if you find it.',
    MORRISPET,
    ['Shared with the auto stand people.'],
  ],
  [
    'Can anyone suggest a good maths tutor for class 10?',
    CHENCHUPET,
    ['Look under Services, there are two.', 'My sister teaches near the park.'],
  ],
  ['The mango stalls on the main road have started. Banganapalli is sweet this week.', GANDHI, []],
  [
    'Free eye check-up camp at the community hall this Sunday, 9 AM to 1 PM.',
    KOTHAPET,
    ['Is it for children too?'],
  ],
  [
    'Our street cricket team won the final! Thank you to everyone who came to cheer.',
    BOSE,
    ['Congratulations!', 'What a last over!'],
  ],
  ['Three puppies need a home. They are healthy and two months old.', NAZIRPET, []],
  ['Which shop repairs mixer grinders on the same day?', MORRISPET, ['Try the one beside the clock tower.']],
  ['Traffic is slow near the bridge because of road work. Take the canal road.', KOTHAPET, []],
  [
    'Selling my old textbooks soon. Any intermediate MPC students here?',
    CHENCHUPET,
    ['Yes, message me the list.'],
  ],
  ['Beautiful sunset from the canal bund today.', BOSE, []],
  [
    'Looking for people to join a morning walking group, 5:30 AM at the park.',
    MORRISPET,
    ['Count me in.', 'From Monday?'],
  ],
  ['The library has new Telugu novels. Membership is open again.', GANDHI, []],
  ['Power is back in our area after two hours.', NAZIRPET, ['Same here.']],
  ['Home-made pickles: which avakaya recipe do you use?', CHENCHUPET, ['More garlic, always.']],
  ['Blood donors needed: O negative. Please share.', KOTHAPET, ['Shared.', 'I can come this evening.']],
  [
    'New to Tenali. Where can I get good filter coffee early in the morning?',
    BOSE,
    ['Near the bus stand, from 5 AM.'],
  ],
  ['Thanks to the auto driver who returned my phone. Good people here.', GANDHI, []],
];

/** [title, price, condition, locality, description] */
const PRODUCTS = [
  ['Samsung 32-inch LED TV', 8500, 'good', MORRISPET, 'Works well. Remote and wall mount included.'],
  ['Wooden double cot with storage', 9000, 'good', CHENCHUPET, 'Solid wood. You need to arrange transport.'],
  [
    'Redmi Note phone, 128 GB',
    7200,
    'good',
    KOTHAPET,
    'One small scratch on the back. Bill and box available.',
  ],
  ['LG fridge, single door', 6500, 'fair', NAZIRPET, 'Cools well, handle is loose.'],
  ['Girls bicycle, 20 inch', 2200, 'good', BOSE, 'Suits ages 7 to 10.'],
  ['Office chair', 1800, 'like_new', GANDHI, 'Used for three months.'],
  ['Class 10 textbooks, full set', 600, 'good', CHENCHUPET, 'English medium. No torn pages.'],
  ['Prestige gas stove, 3 burners', 1500, 'good', MORRISPET, 'Glass top without cracks.'],
  ['Veena with case', 14000, 'good', GANDHI, 'Recently restrung.'],
  ['Washing machine, semi-automatic 7 kg', 5200, 'good', KOTHAPET, 'Selling because we are moving.'],
  ['Cricket bat, English willow', 3200, 'like_new', BOSE, 'Knocked in and ready to play.'],
  ['Handloom cotton saree', 1900, 'new', GANDHI, 'Never worn, with blouse piece.'],
  ['HP laptop, i5, 8 GB', 21000, 'good', NAZIRPET, 'New battery last year. Charger included.'],
  ['Baby pram', 1600, 'fair', MORRISPET, 'Clean, folds flat.'],
  ['Steel almirah', 4800, 'good', KOTHAPET, 'Two keys, both locks work.'],
  ['Sewing machine with motor', 4200, 'good', CHENCHUPET, 'Serviced this year.'],
  ['Dining table with 4 chairs', 7800, 'good', BOSE, 'Chairs re-polished.'],
  ['Inverter and battery', 9500, 'fair', NAZIRPET, 'Runs two fans and lights for about three hours.'],
  ['Study lamp', 350, 'new', MORRISPET, 'In its box.'],
  ['Ceiling fan', 900, 'good', GANDHI, 'Quiet, white.'],
  ['Guitar for beginners', 2600, 'like_new', KOTHAPET, 'With bag and spare strings.'],
];

/** [title, price per day, locality, available] */
const BIKES = [
  ['TVS Jupiter', 350, KOTHAPET, true],
  ['Royal Enfield Classic 350', 900, GANDHI, true],
  ['Hero Splendor Plus', 300, NAZIRPET, true],
  ['Honda Shine', 400, CHENCHUPET, false],
  ['Yamaha FZ', 600, BOSE, true],
  ['Suzuki Access 125', 380, MORRISPET, true],
];

/** [title, price per day, seats, ac, driver, locality] */
const CARS = [
  ['Toyota Innova', 2800, 7, true, 'with_driver', GANDHI],
  ['Maruti Ertiga', 2300, 7, true, 'both', MORRISPET],
  ['Hyundai i20', 1600, 5, true, 'self', NAZIRPET],
  ['Maruti Alto', 1000, 4, false, 'self', CHENCHUPET],
  ['Mahindra Bolero', 2200, 7, false, 'with_driver', BOSE],
];

/** [title, rent, kind, bedrooms, suits, locality, description] */
const HOUSES = [
  [
    'Independent house with garden',
    15000,
    'house',
    3,
    'family',
    CHENCHUPET,
    'Borewell and municipal water. Two months advance.',
  ],
  ['1BHK flat, second floor', 7000, 'flat', 1, 'anyone', KOTHAPET, 'Good light, balcony to the east.'],
  ['Girls hostel, shared room', 5500, 'hostel', undefined, 'anyone', GANDHI, 'Three meals a day included.'],
  ['3BHK flat with lift', 18000, 'flat', 3, 'family', BOSE, 'Car parking and power backup for the lift.'],
  ['Room for one, attached bath', 3800, 'room', undefined, 'bachelors', NAZIRPET, 'Separate entrance.'],
  ['2BHK ground floor', 9500, 'house', 2, 'family', MORRISPET, 'Near schools, with a small backyard.'],
];

/** [name, category, dishes with prices, locality, address, hours] */
const STALLS = [
  [
    'Canal Road Chaat',
    'pani_puri',
    { 'Pani puri': 20, 'Dahi puri': 40, 'Masala chaat': 40 },
    BOSE,
    'Canal Road corner',
    '4 PM to 10 PM',
  ],
  [
    'Amma Bajji Bandi',
    'chaat_snacks',
    { 'Mirchi bajji': 15, 'Aratikaya bajji': 20 },
    MORRISPET,
    'Opposite the park',
    '4 PM to 9 PM',
  ],
  [
    'Midnight Dosa Cart',
    'dosa_idli',
    { 'Butter dosa': 60, 'Karam dosa': 50, 'Idli, four': 30 },
    GANDHI,
    'Near the clock tower',
    '7 PM to 1 AM',
  ],
  [
    'Sugarcane Corner',
    'juice',
    { 'Sugarcane juice': 20, 'Lime soda': 25 },
    KOTHAPET,
    'Bus stand road',
    '10 AM to 8 PM',
  ],
];

/** [title, company, category, type, experience, from, to, per, locality, description] */
const JOBS = [
  [
    'Delivery rider',
    'Tenali Quick Parcels',
    'delivery_logistics',
    'full_time',
    'none',
    12000,
    18000,
    'month',
    MORRISPET,
    'Deliver parcels inside the town on your own bike. Petrol is paid.',
  ],
  [
    'Maths teacher, classes 8 to 10',
    'Vignana Jyothi School',
    'teaching_education',
    'full_time',
    '2_to_5',
    18000,
    25000,
    'month',
    CHENCHUPET,
    'Teach maths to three classes and help students with their homework.',
  ],
  [
    'Evening cashier',
    'Pandu Family Restaurant',
    'restaurants',
    'part_time',
    'under_2',
    300,
    undefined,
    'day',
    KOTHAPET,
    'Look after the bill counter from 6 PM to 11 PM.',
  ],
  [
    'Staff nurse',
    'Sanjeevani Clinic',
    'healthcare',
    'full_time',
    'under_2',
    15000,
    20000,
    'month',
    NAZIRPET,
    'Day and night shifts by turns in a clinic with ten beds.',
  ],
];

/** [type, name, category, knownFor, locality, address, hours, rating, ratings] */
const PLACES = [
  [
    'restaurant',
    'Pandu Family Restaurant',
    'Multi-cuisine',
    'Chicken fry biryani',
    KOTHAPET,
    'First floor, main road',
    '11 AM to 11 PM',
    4.2,
    54,
  ],
  [
    'restaurant',
    'Sri Annapurna Meals',
    'Vegetarian',
    'Banana leaf meals',
    GANDHI,
    'Temple street',
    '11 AM to 3 PM',
    4.8,
    63,
  ],
  [
    'restaurant',
    'Morning Star Bakery',
    'Bakery',
    'Egg puff',
    CHENCHUPET,
    'School road',
    '7 AM to 10 PM',
    4.1,
    12,
  ],
  [
    'restaurant',
    'Tiffin Junction',
    'Tiffin Centre',
    'Ghee karam idli',
    NAZIRPET,
    'Water tank road',
    '6 AM to 11 AM',
    4.5,
    29,
  ],
  ['service', 'Quick Fix Plumbing', 'Plumber', 'Leak repair', KOTHAPET, null, '8 AM to 8 PM', 4.3, 15],
  [
    'service',
    'Vidya Home Tuitions',
    'Tutor',
    'Maths and science',
    CHENCHUPET,
    null,
    'Evenings and Sundays',
    4.9,
    26,
  ],
  [
    'service',
    'Raju Two-Wheeler Works',
    'Mechanic',
    'Same-day service',
    BOSE,
    'Near the petrol station',
    '9 AM to 7 PM',
    4.4,
    33,
  ],
  ['service', 'Clean Nest', 'House Cleaning', 'Deep cleaning', MORRISPET, null, '9 AM to 6 PM'],
  [
    'service',
    'Lens and Light Studio',
    'Photographer',
    'Weddings',
    GANDHI,
    'Above the book shop',
    '10 AM to 8 PM',
    4.7,
    19,
  ],
  ['business', 'Green Leaf Organics', 'Grocery', 'Millets', NAZIRPET, 'Market road', '8 AM to 9 PM'],
  [
    'business',
    'City Mobile Care',
    'Mobiles & Repair',
    'Screen replacement',
    GANDHI,
    'Main road',
    '10 AM to 9 PM',
  ],
  ['business', 'Lucky Sports', 'Sports Goods', 'Cricket kits', BOSE, 'College road', '10 AM to 9 PM'],
  ['business', 'Sampoorna Medicals', 'Pharmacy', 'Home delivery', MORRISPET, 'Hospital road', 'Open all day'],
  ['business', 'Krishna Furniture', 'Furniture', 'Teak cots', CHENCHUPET, 'By-pass road', '10 AM to 8 PM'],
];

/** [name, category, locality, from, to, address] */
const HOTELS = [
  ['Canal View Lodge', 'Lodge', BOSE, 900, 1400, 'Canal Road'],
  ['Sri Residency', 'Hotel', GANDHI, 1800, 3200, 'Main Road'],
  ['Temple Guest House', 'Guest House', KOTHAPET, 700, 1100, 'Temple Street'],
  ['Station Inn', 'Hotel', MORRISPET, 1200, 2000, 'Opposite the railway station'],
];

/** [name, venue, locality, price, days from now, start hour, hours, description] */
const EVENTS = [
  [
    'Open Mic Night',
    'Canal View Hall',
    BOSE,
    50,
    1,
    18,
    3,
    'Songs, poems and stories. Give your name at the door.',
  ],
  ['Free Eye Check-up Camp', 'Community Hall', KOTHAPET, 0, 2, 9, 4, 'Bring any old prescriptions.'],
  [
    'Weekend Farmers Market',
    'Market Yard',
    NAZIRPET,
    0,
    3,
    7,
    5,
    'Vegetables, millets and honey straight from growers.',
  ],
  [
    'Badminton Doubles Cup',
    'Indoor Stadium',
    MORRISPET,
    200,
    8,
    8,
    9,
    'Sixteen teams. Shuttles are provided.',
  ],
  ['Telugu Poetry Evening', 'Town Library', GANDHI, 0, 15, 17, 3, 'Readings by local writers.'],
  ['Kite Festival', 'College Grounds', CHENCHUPET, 0, 22, 15, 3, 'Cotton thread only, please.'],
];

export async function seedMoreSampleData(now = Date.now()) {
  // Older than everything in sampleData.js, so Home still leads with the reference design's examples.
  const past = (i, step = HOUR) => new Date(now - DAY - i * step);
  const save = (Model, rows, common = {}) =>
    Model.insertMany(rows.map((row, i) => ({ createdAt: past(i), ...common, ...row, isSample: true })));

  const people = await save(
    User,
    PEOPLE.map((name) => ({ name, email: `${name.toLowerCase().replace(' ', '.')}@sample.invalid` })),
  );
  const user = await User.create({
    name: 'Sample User',
    email: SAMPLE_USER.email,
    passwordHash: await hashPassword(SAMPLE_USER.password),
    locality: MORRISPET,
    isSample: true,
  });
  const person = (i) => people[i % people.length]._id;
  /** The first item of each list belongs to the sample user. */
  const owner = (i) => (i === 0 ? user._id : person(i));
  const listed = (row, i) => ({ ...row, ownerId: owner(i), phone: PHONE });
  const approved = (row, i) => ({ ...row, ownerId: owner(i), status: 'approved' });

  const placeRows = PLACES.map(
    ([type, name, category, knownFor, locality, address, hours, ratingAverage, ratingCount]) => ({
      type,
      name,
      category,
      knownFor,
      locality,
      address: address ?? undefined,
      hours,
      ratingAverage,
      ratingCount,
      phone: PHONE,
    }),
  );
  const hotelRows = HOTELS.map(([name, category, locality, priceFrom, priceTo, address]) => ({
    type: 'hotel',
    name,
    category,
    locality,
    priceFrom,
    priceTo,
    address,
    phone: PHONE,
  }));
  const eventRows = EVENTS.map(([name, venue, locality, price, days, hour, length, description]) => ({
    name,
    venue,
    locality,
    price,
    description,
    startsAt: tenaliHour(now, days, hour),
    endsAt: tenaliHour(now, days, hour + length),
  }));

  const [posts, products, , , , , , places, events] = await Promise.all([
    save(
      Post,
      POSTS.map(([text, locality, comments], i) => ({
        text,
        locality,
        authorId: owner(i),
        commentCount: comments.length,
        likeCount: i % (people.length + 1),
      })),
    ),
    save(
      Product,
      PRODUCTS.map(([title, price, condition, locality, description]) => ({
        title,
        price,
        condition,
        locality,
        description,
      })).map(listed),
    ),
    save(
      Bike,
      BIKES.map(([title, price, locality, available]) => ({ title, price, locality, available })).map(listed),
    ),
    save(
      Car,
      CARS.map(([title, price, seats, ac, driver, locality]) => ({
        title,
        price,
        seats,
        ac,
        driver,
        locality,
      })).map(listed),
    ),
    save(
      House,
      HOUSES.map(([title, price, kind, bedrooms, suits, locality, description]) => ({
        title,
        price,
        kind,
        bedrooms,
        suits,
        locality,
        description,
      })).map(listed),
    ),
    save(
      StreetFoodListing,
      STALLS.map(([name, category, dishes, locality, address, hours]) => ({
        name,
        category,
        items: Object.entries(dishes).map(([dish, price]) => ({ name: dish, price })),
        priceFrom: Math.min(...Object.values(dishes)),
        priceTo: Math.max(...Object.values(dishes)),
        locality,
        address,
        hours,
      })).map(approved),
    ),
    save(
      Job,
      JOBS.map(
        ([
          title,
          company,
          category,
          employmentType,
          experience,
          salaryFrom,
          salaryTo,
          salaryPer,
          locality,
          description,
        ]) => ({
          title,
          company,
          category,
          employmentType,
          experience,
          salaryFrom,
          salaryTo,
          salaryPer,
          salaryMonthly: (salaryTo ?? salaryFrom) * MONTHS_PAY[salaryPer],
          locality,
          description,
          phone: PHONE,
          applyBy: 'mana',
        }),
      ).map(approved),
    ),
    save(Place, [...placeRows, ...hotelRows].map(approved)),
    save(Event, eventRows.map(approved)),
  ]);

  // Counts shown on posts are backed by real likes and comments.
  const likes = posts.flatMap((post) =>
    people.slice(0, post.likeCount).map(({ _id }) => ({ postId: post._id, userId: _id })),
  );
  const comments = posts.flatMap((post, i) =>
    POSTS[i][2].map((text, n) => ({
      postId: post._id,
      text,
      authorId: person(i + n + 1),
      createdAt: new Date(post.createdAt.getTime() + (n + 1) * 600_000),
    })),
  );
  const placeNamed = (name) => places.find((place) => place.name === name);
  const promoted = (name) => {
    const place = placeNamed(name);
    return { targetType: 'place', targetId: place._id, ownerId: place.ownerId };
  };
  const running = { status: 'approved', sponsored: true, placement: 'offer', startsAt: past(0) };
  const until = (days) => ({ endsAt: new Date(now + days * DAY) });
  const news = { userId: user._id, kind: 'post', targetId: posts[0]._id };

  await Promise.all([
    PostLike.insertMany(likes),
    Comment.insertMany(comments),
    save(
      Promotion,
      [
        {
          ...promoted('Sri Annapurna Meals'),
          ...until(35),
          title: 'Unlimited meals at ₹120',
          subtitle: 'Weekday lunches until 3 PM.',
        },
        {
          ...promoted('City Mobile Care'),
          ...until(36),
          title: 'Free screen guard',
          subtitle: 'With every screen replacement.',
          code: 'GUARD',
        },
        {
          ...promoted('Lucky Sports'),
          ...until(37),
          title: '10% off cricket kits',
          subtitle: 'For school and college teams.',
          code: 'TEAM10',
        },
        {
          ...promoted('Morning Star Bakery'),
          ...until(38),
          title: 'Buy 4 puffs, get 1 free',
          subtitle: 'Every evening from 5 PM.',
        },
      ],
      running,
    ),
    // Something to decide in the approval queue.
    save(Event, [
      {
        name: 'New Year Music Night',
        venue: 'College Grounds',
        locality: CHENCHUPET,
        price: 150,
        startsAt: tenaliHour(now, 9, 19),
        endsAt: tenaliHour(now, 9, 23),
        ownerId: user._id,
        status: 'pending',
      },
    ]),
    Favourite.insertMany([
      { userId: user._id, kind: 'listing', targetId: products[1]._id },
      { userId: user._id, kind: 'place', targetId: placeNamed('Sri Annapurna Meals')._id },
      { userId: user._id, kind: 'event', targetId: events[1]._id },
    ]),
    Notification.insertMany([
      { ...news, type: 'comment', actorIds: [person(1), person(2)], at: new Date(now - HOUR) },
      {
        ...news,
        type: 'decision',
        kind: 'place',
        targetId: places[0]._id,
        outcome: 'approved',
        at: past(0),
        isRead: true,
      },
    ]),
  ]);
}
