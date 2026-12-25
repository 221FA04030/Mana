/**
 * Sample content for the local throwaway database, based on the reference design's own examples.
 * Every record is marked isSample and the site says so. Phone numbers are deliberately undiallable.
 */
import { Event } from '../src/modules/events/event.model.js';
import { Bike, Car, House, Product } from '../src/modules/listings/listing.model.js';
import { Job } from '../src/modules/jobs/job.model.js';
import { Place } from '../src/modules/places/place.model.js';
import { Comment } from '../src/modules/posts/comment.model.js';
import { Post } from '../src/modules/posts/post.model.js';
import { Promotion } from '../src/modules/promotions/promotion.model.js';
import { SUPER_ADMIN } from '../src/modules/access/permissions.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { Report } from '../src/modules/reports/report.model.js';
import { StreetFoodListing } from '../src/modules/streetfood/streetFood.model.js';
import { ROLES, User } from '../src/modules/users/user.model.js';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const PHONE = '+910000000000';
const INDIA_AHEAD = 5.5 * HOUR;
/** A full hour on a day from now, on Tenali's clock: tenaliHour(now, 2, 18) is 6 PM in two days. */
export const tenaliHour = (now, days, hour) =>
  new Date(Math.floor((now + INDIA_AHEAD) / DAY) * DAY - INDIA_AHEAD + days * DAY + hour * HOUR);
/** Signs in to the throwaway site to try the approval queue; see README. */
export const SAMPLE_SUPER_ADMIN = { email: 'super@sample.invalid', password: 'sample-super' };
export const SAMPLE_ADMIN = { email: 'admin@sample.invalid', password: 'sample-admin' };

export async function seedSampleData(now = Date.now()) {
  const at = (ms) => new Date(now + ms);
  /** Saves records so that the first one listed is the newest. */
  const save = (Model, common, rows) =>
    Model.insertMany(
      rows.map((row, i) => ({ createdAt: at(-(i + 1) * HOUR), ...common, ...row, isSample: true })),
    );

  const [ramesh, lakshmi, anil] = await save(User, {}, [
    { name: 'Ramesh Babu', email: 'ramesh@sample.invalid' },
    { name: 'Lakshmi Prasanna', email: 'lakshmi@sample.invalid' },
    { name: 'Anil Kumar', email: 'anil@sample.invalid' },
  ]);
  for (const [name, role, { email, password }] of [
    ['Sample Admin', ROLES.ADMIN, SAMPLE_ADMIN],
    ['Sample Super Admin', SUPER_ADMIN, SAMPLE_SUPER_ADMIN],
  ]) {
    await User.create({ name, email, passwordHash: await hashPassword(password), role, isSample: true });
  }
  const ownerId = ramesh._id;
  const listed = { ownerId, phone: PHONE };
  const approved = { ownerId, status: 'approved' };
  const running = { ...approved, startsAt: at(-DAY), endsAt: at(30 * DAY) };

  const posts = await save(Post, {}, [
    {
      authorId: ramesh._id,
      locality: 'Morrispet',
      createdAt: at(-HOUR / 3),
      text: 'Fresh Kolakaluru organic greens and gongura stalls are open near Gandhi Chowk until 8:30 PM.',
    },
    {
      authorId: lakshmi._id,
      locality: 'Chenchupet',
      text: 'Tried the new ginger chutney punugulu near RTC Bus Stand, crispy and super fresh!',
      createdAt: at(-HOUR),
    },
    {
      authorId: anil._id,
      locality: 'Kothapet',
      createdAt: at(-5 * HOUR),
      text: 'Anyone up for weekend badminton? We need two more players.',
    },
  ]);
  const comments = [
    { postId: posts[0]._id, authorId: anil._id, text: 'Are the gongura bunches still ₹10?' },
    { postId: posts[0]._id, authorId: lakshmi._id, text: 'Yes, and the palak is very fresh today.' },
    { postId: posts[2]._id, authorId: ramesh._id, text: 'Count me in for Sunday morning.' },
  ];

  await Promise.all([
    Report.create({
      reporterId: lakshmi._id,
      kind: 'post',
      targetId: posts[2]._id,
      reason: 'wrong',
      note: 'The game was last week.',
    }),
    Comment.insertMany(comments.map((row, i) => ({ ...row, createdAt: at(-(i + 1) * 60_000) }))),
    ...posts.map((post) => {
      const commentCount = comments.filter(({ postId }) => postId === post._id).length;
      return Post.updateOne({ _id: post._id }, { commentCount });
    }),
    save(Product, listed, [
      { title: 'Royal Enfield 350', price: 145000, condition: 'like_new', locality: 'Morrispet' },
      { title: 'Activa 6G (2023)', price: 64000, condition: 'good', locality: 'Kothapet' },
      {
        title: 'Teak study table',
        price: 3500,
        condition: 'good',
        category: 'furniture',
        locality: 'Nazirpet',
      },
      {
        title: 'Air cooler, 40 litres',
        price: 2800,
        condition: 'fair',
        category: 'appliances',
        locality: 'Chenchupet',
      },
    ]),
    save(Bike, listed, [
      {
        title: 'Honda Activa 6G',
        price: 350,
        pricePerHour: 50,
        pricePerWeek: 2100,
        brand: 'Honda',
        kind: 'scooter',
        locality: 'Morrispet',
        address: 'Near Railway Station',
      },
      { title: 'Bajaj Pulsar 150', price: 500, brand: 'Bajaj', kind: 'motorcycle', locality: 'Bose Road' },
    ]),
    save(Car, listed, [
      {
        title: 'Suzuki Swift',
        price: 1400,
        brand: 'Maruti Suzuki',
        kind: 'hatchback',
        seats: 5,
        ac: true,
        driver: 'both',
        locality: 'Kothapet',
      },
    ]),
    save(House, listed, [
      {
        title: 'Bright 2BHK Flat',
        price: 11500,
        kind: 'flat',
        bedrooms: 2,
        furnishing: 'semi',
        suits: 'family',
        locality: 'Morrispet',
        address: 'Morrispet 3rd Lane',
      },
      { title: 'Single Room near RTC', price: 4500, kind: 'room', suits: 'bachelors', locality: 'Kothapet' },
    ]),
    save(StreetFoodListing, approved, [
      {
        name: 'Babai Tiffins',
        vendorName: 'Babai',
        category: 'tiffins',
        items: [
          { name: 'Punugulu', price: 30 },
          { name: 'Idli, four', price: 35 },
        ],
        priceFrom: 30,
        priceTo: 35,
        locality: 'Kothapet',
        address: 'Guntur Rd',
        phone: PHONE,
        hours: '6 AM to 11 AM, every day',
        description: 'Hot punugulu and idli with ginger and coconut chutney.',
      },
    ]),
    save(Job, approved, [
      {
        title: 'Shop assistant',
        company: 'Sri Venkateswara Silks',
        category: 'retail_shops',
        description: 'Show sarees to customers, keep the shelves tidy and help at the counter.',
        responsibilities: 'Help customers choose\nKeep the shelves in order\nPack what is sold',
        qualifications: '10th class or more\nSpeaks Telugu well',
        experience: 'none',
        employmentType: 'full_time',
        salaryFrom: 10000,
        salaryTo: 13000,
        salaryPer: 'month',
        salaryMonthly: 13000,
        workingHours: '10 AM to 8 PM, Sunday off',
        locality: 'Gandhi Chowk',
        address: 'Main Road',
        phone: PHONE,
        applyBy: 'mana',
        deadline: at(20 * DAY),
      },
      {
        title: 'Web developer',
        company: 'Pinakini Software',
        category: 'software_it',
        description: 'Build and look after websites for local businesses, with a small team.',
        experience: 'under_2',
        employmentType: 'full_time',
        salaryFrom: 240000,
        salaryTo: 360000,
        salaryPer: 'year',
        salaryMonthly: 30000,
        locality: 'Bose Road',
        email: 'jobs@sample.invalid',
        applyBy: 'link',
        applyUrl: 'https://example.com/jobs',
      },
    ]),
    save(Place, approved, [
      {
        type: 'restaurant',
        name: 'Sai Andhra Spice',
        category: 'Andhra Dining',
        knownFor: 'Dum Biryani',
        locality: 'Bose Road',
        address: 'Bose Rd',
        phone: PHONE,
        hours: '11 AM to 11 PM',
        ratingAverage: 4.7,
        ratingCount: 31,
      },
      {
        type: 'hotel',
        name: 'Hotel Mourya Grand',
        category: 'Hotel',
        priceFrom: 1650,
        priceTo: 2800,
        locality: 'Morrispet',
        address: 'Station Rd',
      },
      {
        type: 'service',
        name: 'Srinivas Electricals',
        category: 'Electrician',
        locality: 'Morrispet',
        phone: PHONE,
      },
      {
        type: 'service',
        name: 'Nagarjuna Home Care',
        category: 'AC & Plumbing',
        locality: 'Nazirpet',
        phone: PHONE,
        ratingAverage: 4.9,
        ratingCount: 18,
      },
      {
        type: 'business',
        name: 'Sri Venkateswara Silks',
        category: 'Handloom & Bridal',
        locality: 'Gandhi Chowk',
        address: 'Main Road',
      },
      {
        type: 'business',
        name: 'Tenali Book House',
        category: 'Books & Stationery',
        locality: 'Gandhi Chowk',
        address: 'Beside the clock tower',
        status: 'pending',
      },
    ]),
    save(Event, { ownerId, status: 'approved' }, [
      {
        name: 'Kuchipudi Evening',
        venue: 'Kaviraja Park',
        locality: 'Morrispet',
        price: 0,
        startsAt: tenaliHour(now, 5, 18),
        endsAt: tenaliHour(now, 5, 21),
        description: 'Students from three local schools perform. Seats are first come, first served.',
      },
      {
        name: 'Inter-college Coding Day',
        venue: 'Town Hall',
        locality: 'Gandhi Chowk',
        price: 100,
        startsAt: tenaliHour(now, 12, 10),
        endsAt: tenaliHour(now, 12, 16),
        registrationUrl: 'https://example.com/register',
      },
    ]),
    save(Promotion, { ...running, placement: 'banner', sponsored: false }, [
      {
        module: 'streetfood',
        tone: 'mint',
        tag: 'Street Food',
        title: 'Morning Punugulu Combo ₹49',
        subtitle: 'Babai Tiffins · Guntur Rd',
        endsAt: at(10 * DAY),
      },
      {
        module: 'houses',
        tone: 'blue',
        tag: 'No Broker',
        title: '2BHK Flat in Morrispet',
        subtitle: '₹11,500/mo · Covered Parking',
        endsAt: at(11 * DAY),
      },
      {
        module: 'businesses',
        tone: 'coral',
        tag: 'Festive Sale',
        title: '15% Off Handloom Silks',
        subtitle: 'Venkateswara Silks · Main Rd',
        endsAt: at(12 * DAY),
      },
      {
        module: 'events',
        tone: 'amber',
        tag: 'Event',
        title: 'Tenali Kuchipudi Evening',
        subtitle: 'Kaviraja Park · Free Entry',
        endsAt: at(13 * DAY),
      },
    ]),
    save(Promotion, { ...running, placement: 'offer', sponsored: true }, [
      {
        title: '20% Off Family Feast at Spice Courtyard',
        subtitle: 'Valid on dine-in and takeaway orders on Bose Road.',
        code: 'TENALI20',
      },
    ]),
  ]);
}
