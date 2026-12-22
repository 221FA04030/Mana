/**
 * Made-up town news. The site has no news section, so these are community posts by a demo account, and each
 * says that it is demo content before anything else. [locality, text, photos, likes, comments as [author, text]]
 */
const LABEL = 'DEMO CONTENT, not real news.';

export const NEWS_AUTHOR = 'news';

export const NEWS = [
  [
    'Bose Road',
    'Bose Road resurfacing to start after the festival week. Work will happen at night so that shops can stay open.',
    ['road'],
    12,
    [['nagur', 'Night work is a good idea.']],
  ],
  [
    'Gandhi Chowk',
    'Town library extends its hours. The reading room will stay open until 9 PM during the exam season.',
    ['library'],
    16,
    [['anusha', 'My students will be happy.']],
  ],
  [
    'Morrispet',
    'Drinking water supply will be off from 10 AM to 2 PM on Saturday while a valve is replaced. Please store what you need.',
    [],
    7,
    [['jyothi', 'Thanks for telling us early.']],
  ],
  [
    'Kothapet',
    'Sixty stalls expected at this year’s food carnival, with one lane kept only for home cooks.',
    ['meals'],
    14,
    [],
  ],
  [
    'Chenchupet',
    'Government school opens a new computer lab with thirty machines. Evening classes for parents begin next month.',
    ['college'],
    18,
    [['kishore', 'Can grandparents join too?']],
  ],
  [
    'Nazirpet',
    'Canal bund walking path gets forty new lights. Residents had asked for them since last summer.',
    ['canal'],
    11,
    [],
  ],
  [
    'Morrispet',
    'Free health camp screens 300 people in one day. The next one is planned in Kothapet.',
    ['eyecamp'],
    9,
    [],
  ],
  [
    'Bose Road',
    'Two more evening buses proposed between the bus stand and the college road. Send your suggestions to the ward office.',
    [],
    10,
    [['teja', 'One at 8:30 PM would help everyone.']],
  ],
].map(([locality, text, ...rest]) => [locality, `${LABEL} ${text}`, ...rest]);
