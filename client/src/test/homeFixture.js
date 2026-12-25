/**
 * Test fixture: an answer from GET /api/v1/home.
 * Its shape follows server/src/modules/home/home.view.js; phone numbers are undiallable.
 */
const HOUR = 3_600_000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const nearFirst = (items, locality) =>
  [...items].sort((a, b) => (b.locality === locality) - (a.locality === locality));

export function sampleHome(locality) {
  return {
    banners: [
      {
        id: 'b1',
        module: 'streetfood',
        tone: 'mint',
        tag: 'Street Food',
        title: 'Morning Punugulu Combo ₹49',
        subtitle: 'Babai Tiffins · Guntur Rd',
      },
      {
        id: 'b2',
        module: 'houses',
        tone: 'blue',
        tag: 'No Broker',
        title: '2BHK Flat in Morrispet',
        subtitle: '₹11,500/mo · Covered Parking',
      },
      {
        id: 'b3',
        module: 'businesses',
        tone: 'coral',
        tag: 'Festive Sale',
        title: '15% Off Handloom Silks',
        subtitle: 'Venkateswara Silks · Main Rd',
      },
      {
        id: 'b4',
        module: 'events',
        tone: 'amber',
        tag: 'Event',
        title: 'Tenali Kuchipudi Evening',
        subtitle: 'Kaviraja Park · Free Entry',
      },
    ],
    community: nearFirst(
      [
        {
          id: 'p1',
          author: { id: 'u1', name: 'Ramesh Babu' },
          locality: 'Morrispet',
          createdAt: ago(HOUR / 3),
          text: 'Fresh Kolakaluru organic greens and gongura stalls are open near Gandhi Chowk until 8:30 PM.',
          likeCount: 34,
          commentCount: 12,
        },
        {
          id: 'p2',
          author: { id: 'u2', name: 'Lakshmi Prasanna' },
          locality: 'Chenchupet',
          createdAt: ago(HOUR),
          text: 'Tried the new ginger chutney punugulu near RTC Bus Stand, crispy and super fresh!',
          likeCount: 28,
          commentCount: 9,
        },
        {
          id: 'p3',
          author: { id: 'u3', name: 'Anil Kumar' },
          locality: 'Kothapet',
          createdAt: ago(5 * HOUR),
          text: 'Anyone up for weekend badminton? We need two more players.',
          likeCount: 11,
          commentCount: 6,
        },
      ],
      locality,
    ),
    marketplace: nearFirst(
      [
        {
          id: 'm1',
          type: 'product',
          title: 'Royal Enfield 350',
          price: 145000,
          condition: 'like_new',
          locality: 'Morrispet',
        },
        {
          id: 'm2',
          type: 'product',
          title: 'Activa 6G (2023)',
          price: 64000,
          condition: 'good',
          locality: 'Kothapet',
        },
        {
          id: 'm3',
          type: 'product',
          title: 'Teak study table',
          price: 3500,
          condition: 'good',
          locality: 'Nazirpet',
        },
        {
          id: 'm4',
          type: 'product',
          title: 'Air cooler, 40 litres',
          price: 2800,
          condition: 'fair',
          locality: 'Chenchupet',
        },
      ],
      locality,
    ),
    rides: [
      {
        id: 'r1',
        type: 'bike',
        name: 'Honda Activa 6G',
        pricePerDay: 350,
        label: 'Available Now',
        note: 'Near Railway Station',
      },
      {
        id: 'r2',
        type: 'bike',
        name: 'Bajaj Pulsar 150',
        pricePerDay: 500,
        label: 'Available Now',
        note: 'Bose Road',
      },
      {
        id: 'r3',
        type: 'car',
        name: 'Suzuki Swift',
        pricePerDay: 1400,
        label: '5 Seater · AC',
        note: 'Self-drive or with driver',
      },
    ],
    homes: nearFirst(
      [
        {
          id: 'h1',
          type: 'house',
          title: 'Bright 2BHK Flat',
          tag: '2 BHK · Family',
          address: 'Morrispet 3rd Lane',
          locality: 'Morrispet',
          rentPerMonth: 11500,
        },
        {
          id: 'h2',
          type: 'house',
          title: 'Single Room near RTC',
          tag: 'Room · Bachelors',
          address: 'Kothapet',
          locality: 'Kothapet',
          rentPerMonth: 4500,
        },
      ],
      locality,
    ),
    food: [
      {
        id: 'f1',
        type: 'street-food',
        name: 'Babai Tiffins',
        category: 'tiffins',
        dishes: ['Punugulu'],
        locality: 'Kothapet',
      },
      {
        id: 'f2',
        type: 'restaurant',
        name: 'Sai Andhra Spice',
        label: 'Andhra Dining',
        detail: 'Dum Biryani · Bose Rd',
        rating: 4.7,
      },
    ],
    stays: [
      {
        id: 's1',
        type: 'hotel',
        name: 'Hotel Mourya Grand',
        priceFrom: 1650,
        priceTo: 2800,
        address: 'Station Rd',
      },
    ],
    events: [
      {
        id: 'e1',
        name: 'Kuchipudi Evening',
        startsAt: '2026-12-26T12:30:00.000Z',
        venue: 'Kaviraja Park',
        price: 0,
      },
    ],
    services: [
      {
        id: 'v1',
        type: 'service',
        trade: 'Electrician',
        name: 'Srinivas Electricals',
        locality: 'Morrispet',
        phone: '+910000000000',
      },
      {
        id: 'v2',
        type: 'service',
        trade: 'AC & Plumbing',
        name: 'Nagarjuna Home Care',
        locality: 'Nazirpet',
        rating: 4.9,
        phone: '+910000000000',
      },
    ],
    businesses: [
      {
        id: 'z1',
        type: 'business',
        category: 'Handloom & Bridal',
        name: 'Sri Venkateswara Silks',
        address: 'Main Road, Gandhi Chowk',
      },
    ],
    offers: [
      {
        id: 'o1',
        title: '20% Off Family Feast at Spice Courtyard',
        subtitle: 'Valid on dine-in and takeaway orders on Bose Road.',
        code: 'TENALI20',
        sponsored: true,
      },
    ],
  };
}
