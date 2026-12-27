// Everything you are likely to change lives in this file: prices, options, texts, works.

window.ITAN = {
  // true = portfolio only: no prices, bag, checkout or ordering. Set to false to bring the shop back.
  portfolio: true,
  artist: 'Tobi Bello',
  instagram: 'https://www.instagram.com/itan.archive',

  // The artist's story on the Info page, one entry per paragraph.
  about: {
    photo: 'images/web/artist.jpg',
    story: [
      'Before I became a photographer, I was a storyteller.',
      'I grew up listening to my grandmother tell stories about our heritage, the old Oyo Empire and the remarkable creativity that existed within it. Stories of artisans, dancers, carvers and people whose talents became an expression of their culture and identity. Through her stories, I developed an appreciation for the beauty of my Yoruba heritage and the importance of preserving it.',
      'My father was an artist and a photographer. Some of my earliest memories are of being carried on his shoulders while he painted, watching him work, and observing how he photographed nature, family occasions and the places we visited. He saw the creative side of me long before I fully understood it myself.',
      'Growing up, I drew, painted and wrote stories. I could narrate an entire movie to my friends, bringing characters and scenes to life through words and imagination. Creativity was never something I consciously decided to pursue; it was simply how I experienced the world.',
      'Photography eventually became another language through which I could tell those stories.',
      'I am Abdulrahman Oluwatobi Bello, professionally known as Tobi Bello, a Nigerian-born visual artist and photographer based in the United Kingdom.',
      'My work draws from my heritage, personal experiences, imagination and curiosity about the world around me. I find inspiration in everyday life, human emotions, cultural traditions, the beauty of nature and the things we often pass by without noticing.',
      'Through photography, I explore African identity, cultural heritage, human connection, conceptual storytelling, fashion and the natural world. I am drawn to images that feel like memories, photographs that carry emotion and compositions that exist somewhere between reality and imagination.',
      'ÌTÀN, a Yoruba word meaning story or history, is an extension of who I am. It brings together the storyteller I was as a child, the artistic influences I inherited from my father, the cultural memories my grandmother passed down to me and the artist I continue to become.',
      'In many ways, I am still doing what I did as a child, telling stories.',
      'Only now, light is my ink, and the world is my canvas.',
    ],
  },

  // PLACEHOLDER PRICES (in GBP). Replace with your real ones.
  pricing: {
    base: 60,
    papers: [
      { id: 'matte', name: 'Matte art paper', add: 0 },
      { id: 'fineart', name: 'Deluxe fine art paper', add: 20 },
      { id: 'cotton', name: 'Cotton rag (310gsm)', add: 35 },
    ],
    sizes: [ // w and h are inches, used to hang the print to scale in "View in room"
      { id: 'a3', name: '11.7 × 16.5" (A3)', w: 11.7, h: 16.5, add: 0 },
      { id: 'a2', name: '16.5 × 23.4" (A2)', w: 16.5, h: 23.4, add: 30 },
      { id: 'a1', name: '23.4 × 33.1" (A1)', w: 23.4, h: 33.1, add: 70 },
      { id: 'a0', name: '33.1 × 46.8" (A0)', w: 33.1, h: 46.8, add: 130 },
    ],
    signatures: [
      { id: 'unsigned', name: 'Unsigned', add: 0 },
      { id: 'signed', name: 'Signed and numbered', add: 40 },
    ],
    frames: [
      { id: 'none', name: 'Unframed', add: 0 },
      { id: 'classic', name: 'Classic frame', add: 55 },
      { id: 'canvas', name: 'Framed canvas', add: 90 },
    ],
    edition: 25, // PLACEHOLDER edition size
  },

  // PLACEHOLDER exchange rates from GBP.
  currencies: {
    GBP: { symbol: '£', rate: 1 },
    USD: { symbol: '$', rate: 1.3 },
    EUR: { symbol: '€', rate: 1.16 },
    NGN: { symbol: '₦', rate: 2000 },
  },

  // Room photos for "View in room" (images/rooms). Bedroom and study are from Pexels, free for commercial use;
  // the gallery was supplied by the owner.
  // Positions are measured on the photo scaled to 1000px wide:
  // height = photo height, x/y = where the print is centred, limit = top of the furniture,
  // ppi = pixels per inch of wall.
  rooms: [
    { id: 'gallery', name: 'Gallery', height: 1336, x: 499, y: 690, limit: 880, ppi: 6 },
    { id: 'bedroom', name: 'Bedroom', height: 668, x: 498, y: 185, limit: 328, ppi: 5.6 },
    { id: 'study', name: 'Study', height: 667, x: 515, y: 215, limit: 398, ppi: 7 },
  ],

  series: [
    {
      id: 'showman',
      title: 'The Greatest Showman',
      subtitle: 'Adekunle Gold at Blue Note, London',
      year: '2026',
      short: 'There is an art to owning the stage.',
      story: [
        'There is an art to owning the stage, and Adekunle Gold embodies it effortlessly.',
        'A moment in time, captured at Blue Note, London. A celebration of music, expression and the art of performance.',
      ],
      credit: 'Featuring @adekunlegold.',
    },
    {
      id: 'aje',
      title: 'Àjé',
      subtitle: 'Auntie Labake’s Good Day',
      year: '2025',
      short: 'Every day is a good market day.',
      story: [
        'Growing up, we knew women like Auntie Labake. The market women of the early 2000s who travelled from Cotonou to Abidjan, Lagos to Oyo, doing business and building wealth.',
        'They wore their finest lace, adorned themselves in gold and ẹ̀gbà ọ̀run, and carried themselves with an elegance entirely their own. They worked hard, laughed freely and knew how to enjoy life.',
        'Auntie Labake reminds me of my grandmother, Maami, a market woman herself. She was one of one: poised, kind-hearted and prosperous. Rich in wealth, but even richer in soul and spirit.',
        'Perhaps a good market day was never just about the money made, but also about having a beautiful life to return to.',
      ],
      credit: 'Model @theuniquehikmah___. Shot on Sony Alpha.',
    },
    {
      id: 'before',
      title: 'Before Me, After Me',
      subtitle: 'Four generations of womanhood',
      year: '',
      short: 'A portrait of time, love and legacy.',
      story: [
        'Four generations. A lifetime of memories and another just beginning.',
        'An ode to the women before us and the pieces of them we carry into tomorrow.',
      ],
      credit: 'Featuring the beautiful family @misfay.',
    },
    {
      id: 'melody',
      title: 'The Unspoken Melody',
      subtitle: 'Nottingham',
      year: '2024',
      short: 'Some connections are made without words.',
      story: [
        'I met him on the streets of Nottingham in 2024, amidst the sounds and celebrations of a festival.',
        'We barely exchanged words, but something about his presence stayed with me.',
        'I never got to hear his full story.',
      ],
      credit: '',
    },
    {
      id: 'asiam',
      title: 'As I Am',
      subtitle: 'Perhaps he was always this person',
      year: '',
      short: 'Perhaps he was always this person.',
      story: [
        '“You’ve changed,” she said.',
        'He held her gaze, unflinching.',
        '“No. You’ve just never met me without my fears.”',
      ],
      credit: 'Featuring @_jamiuu.',
    },
  ],

  // id = photo file name in images/web and images/thumb
  works: [
    { id: 'p5_1', series: 'showman', title: 'The Greatest Showman I' },
    { id: 'p5_2', series: 'showman', title: 'The Greatest Showman II' },
    { id: 'p5_3', series: 'showman', title: 'The Greatest Showman III' },
    { id: 'p5_4', series: 'showman', title: 'The Greatest Showman IV' },
    { id: 'p5_5', series: 'showman', title: 'The Greatest Showman V' },
    { id: 'p5_6', series: 'showman', title: 'The Greatest Showman VI' },
    { id: 'p5_7', series: 'showman', title: 'The Greatest Showman VII' },
    { id: 'p5_8', series: 'showman', title: 'The Greatest Showman VIII' },
    { id: 'p5_9', series: 'showman', title: 'The Greatest Showman IX' },
    { id: 'p5_10', series: 'showman', title: 'The Greatest Showman X' },
    { id: 'p5_11', series: 'showman', title: 'The Greatest Showman XI' },
    { id: 'p4_1', series: 'aje', title: 'Àjé I' },
    { id: 'p4_3', series: 'aje', title: 'Àjé II' },
    { id: 'p4_4', series: 'aje', title: 'Àjé III' },
    { id: 'p4_6', series: 'aje', title: 'Àjé IV' },
    { id: 'p4_7', series: 'aje', title: 'Àjé V' },
    { id: 'p4_8', series: 'aje', title: 'Àjé VI' },
    { id: 'p4_10', series: 'aje', title: 'Àjé VII' },
    { id: 'p2_7', series: 'before', title: 'Before Me, After Me I' },
    { id: 'p2_5', series: 'before', title: 'Before Me, After Me II' },
    { id: 'p2_1', series: 'before', title: 'Before Me, After Me III' },
    { id: 'p2_3', series: 'before', title: 'Before Me, After Me IV' },
    { id: 'p2_4', series: 'before', title: 'Before Me, After Me V' },
    { id: 'p2_6', series: 'before', title: 'Before Me, After Me VI' },
    { id: 'p1_1', series: 'melody', title: 'The Unspoken Melody I' },
    { id: 'p1_7', series: 'melody', title: 'The Unspoken Melody II' },
    { id: 'p3_1', series: 'asiam', title: 'As I Am I' },
    { id: 'p3_3', series: 'asiam', title: 'As I Am II' },
  ],
};
