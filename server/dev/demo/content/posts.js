/**
 * Community posts, newest first: neighbours talking, plus the town, school, business and culture updates
 * people share here. [author, locality, text, photos, likes, comments as [author, text]]
 */
const M = 'Morrispet';
const C = 'Chenchupet';
const K = 'Kothapet';
const N = 'Nazirpet';
const G = 'Gandhi Chowk';
const B = 'Bose Road';

export const POSTS = [
  [
    'hema',
    N,
    'Fresh gongura and palak have just come in at the market road stalls. ఈ రోజు గోంగూర చాలా తాజాగా ఉంది!',
    ['vegetables'],
    9,
    [
      ['anusha', 'How much is a bunch today?'],
      ['hema', '₹10, or three for ₹25.'],
      ['meena', 'Gongura pachadi tonight then!'],
    ],
  ],
  [
    'user',
    M,
    'The new benches at the park are finally in. Took my parents for a walk and they loved it.',
    ['tree'],
    12,
    [
      ['teja', 'The lights work too now.'],
      ['jyothi', 'Hope we all keep it clean.'],
    ],
  ],
  [
    'kishore',
    K,
    'Road work update: the stretch near the bus stand is one-way until Saturday. Use the old market lane if you are in a hurry.',
    ['road'],
    15,
    [
      ['bhavani', 'Thank you, saved me twenty minutes.'],
      ['nagur', 'Autos are also going that way.'],
    ],
  ],
  [
    'meena',
    G,
    'Rehearsals for the Carnatic evening are going well. Students as young as eight are singing. Do come and encourage them.',
    [],
    11,
    [['swathi', 'We will be there with the kids.']],
  ],
  [
    'anusha',
    C,
    'Class 10 pre-final timetable is out in most schools. If your child needs help with maths, start with past papers and not guides.',
    [],
    8,
    [
      ['rehana', 'Where can we get past papers?'],
      ['anusha', 'The book shops on Library lane keep them.'],
    ],
  ],
  [
    'owner',
    G,
    'Lakshmi Silk Story will stay open until 10:30 PM this week for wedding shopping. Tea is on us!',
    ['saree2'],
    6,
    [
      ['meena', 'Has the new Uppada stock come?'],
      ['owner', 'Yes, it arrived yesterday.'],
    ],
  ],
  [
    'nagur',
    N,
    'Lost: a brown wallet near the railway station with a college ID inside. Please comment here if you find it.',
    [],
    4,
    [
      ['teja', 'Shared with the auto stand group.'],
      ['nagur', 'Found! Thank you all.'],
    ],
  ],
  [
    'swathi',
    B,
    'Sunset from the canal bund today. తెనాలి అందం!',
    ['sunset'],
    17,
    [
      ['gopi', 'What a colour!'],
      ['user', 'Which side of the canal is this?'],
      ['swathi', 'Near the footbridge.'],
    ],
  ],
  [
    'john',
    M,
    'O negative blood is needed at a hospital in town this evening. Please comment if you can help, and share.',
    [],
    14,
    [
      ['kishore', 'I can come at 6.'],
      ['bhavani', 'Shared.'],
      ['john', 'We have enough donors now. Bless you all.'],
    ],
  ],
  [
    'teja',
    M,
    'Our college team is through to the final of the inter-college cricket cup. Come and cheer on Sunday!',
    [],
    13,
    [
      ['kishore', 'Which ground?'],
      ['teja', 'College Grounds, 9 AM.'],
    ],
  ],
  [
    'gopi',
    N,
    'Paddy harvest is nearly done in the villages around us. The fields look golden from the train.',
    ['paddy'],
    10,
    [],
  ],
  [
    'rehana',
    C,
    'Which avakaya recipe do you all use? My grandmother’s has more garlic than mango.',
    ['pickle'],
    7,
    [
      ['meena', 'More garlic is always right.'],
      ['hema', 'Use cold-pressed sesame oil.'],
    ],
  ],
  [
    'bhavani',
    K,
    'Water supply will be off tomorrow from 7 AM to 11 AM in our lane for pipe repairs. Fill your drums tonight.',
    [],
    9,
    [['imran', 'Thanks for telling us.']],
  ],
  [
    'jyothi',
    M,
    'The dance students practised for three hours today. Kuchipudi evening is going to be special.',
    [],
    16,
    [
      ['anusha', 'Is there parking near the park?'],
      ['jyothi', 'Yes, at the school next door.'],
    ],
  ],
  [
    'prasad',
    B,
    'We are hiring two kitchen helpers at Pakka Biryani House. Training given. Come and talk to us any afternoon.',
    ['biryani'],
    5,
    [
      ['gopi', 'Is food included?'],
      ['prasad', 'Yes, both meals.'],
    ],
  ],
  [
    'user',
    M,
    'New to the area: is there a good place for filter coffee before 6 in the morning?',
    ['coffee'],
    6,
    [
      ['meena', 'Library lane. They open at 6 sharp.'],
      ['imran', 'Tea near the auto stand from 5!'],
    ],
  ],
  [
    'satya',
    C,
    'Morning trains were late today because of fog. Check the running status before you leave home.',
    ['railway'],
    8,
    [],
  ],
  [
    'anusha',
    C,
    'Three healthy puppies need a home. They are two months old and have had their first vaccine.',
    ['puppy'],
    18,
    [
      ['rehana', 'My daughter wants one. Can we visit?'],
      ['anusha', 'Of course, any evening after 5.'],
    ],
  ],
  [
    'meena',
    G,
    'The library has 200 new Telugu novels, and student membership has reopened. Take a photo and your ID.',
    ['library'],
    11,
    [['teja', 'Is the reading room open on Sunday?']],
  ],
  [
    'kishore',
    K,
    'Street lights on the canal side are repaired. It feels much safer to walk there now.',
    ['canal'],
    12,
    [],
  ],
  [
    'imran',
    K,
    'Thank you to the auto driver who returned my phone last night. మంచి మనుషులు ఉన్న ఊరు.',
    [],
    15,
    [['nagur', 'Proud of our auto drivers.']],
  ],
  [
    'swathi',
    B,
    'Looking for four people to start a morning walking group. 5:30 at the park, any pace.',
    [],
    7,
    [
      ['user', 'Count me in.'],
      ['bhavani', 'From Monday?'],
      ['swathi', 'Monday it is.'],
    ],
  ],
  [
    'hema',
    N,
    'We made a hundred boxes of pootharekulu for one wedding this week. The whole street smells of ghee!',
    ['sweets'],
    13,
    [['rehana', 'Please keep one box for me.']],
  ],
  [
    'gopi',
    N,
    'Forty saplings from last year’s drive are now taller than me. Join us for the next one.',
    ['tree'],
    9,
    [],
  ],
  [
    'ravi',
    B,
    'Exam season reminder: Campus shops are printing at half price before 10 AM this week.',
    [],
    3,
    [],
  ],
  [
    'teja',
    M,
    'Festival market photos from this evening. So many colours on one street!',
    ['flowers'],
    14,
    [['swathi', 'Lovely!']],
  ],
];

/** Removed by an admin; its author has been told. */
export const HIDDEN_POST = [
  'ravi',
  B,
  'Double your money in 30 days. Message me now for details.',
  [],
  0,
  [],
];
