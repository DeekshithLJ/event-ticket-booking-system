import bcrypt from 'bcryptjs';
import { db } from '../src/db';

const SEED_EVENTS = [
  {
    code: 'EVT-101',
    name: 'Indie Nights',
    category: 'Music',
    venue: 'Riverside Arena',
    description:
      'An intimate open-air showcase featuring four breakthrough indie bands, acoustic sets by the riverfront, and curated food trucks.',
    price: 300,
    availableSeats: 50,
  },
  {
    code: 'EVT-102',
    name: 'Jazz Evening',
    category: 'Music',
    venue: 'Town Hall',
    description:
      'Classic quartet improvisations, brass ensembles, and candlelit acoustic seating inside the historic Town Hall auditorium.',
    price: 400,
    availableSeats: 60,
  },
  {
    code: 'EVT-103',
    name: 'DevConf',
    category: 'Tech',
    venue: 'Riverside Arena',
    description:
      'Full-day engineering conference covering distributed systems, modern TypeScript architecture, and live architecture critiques.',
    price: 500,
    availableSeats: 70,
  },
  {
    code: 'EVT-104',
    name: 'AI Summit',
    category: 'Tech',
    venue: 'Town Hall',
    description:
      'Keynotes, hands-on workshops, and panel discussions with ML researchers and product builders shipping production AI.',
    price: 600,
    availableSeats: 80,
  },
  {
    code: 'EVT-105',
    name: 'Stand-up Special',
    category: 'Comedy',
    venue: 'Riverside Arena',
    description:
      'Ninety minutes of sharp observational comedy from touring headliners with zero intermissions and front-row cabaret seating.',
    price: 700,
    availableSeats: 90,
  },
  {
    code: 'EVT-106',
    name: 'Open Mic',
    category: 'Comedy',
    venue: 'Town Hall',
    description:
      'Fresh five-minute sets from emerging comics, surprise drop-ins, and crowd-work rounds hosted every Friday night.',
    price: 800,
    availableSeats: 100,
  },
  {
    code: 'EVT-107',
    name: 'City Marathon',
    category: 'Sports',
    venue: 'Riverside Arena',
    description:
      'Timed 10K and half-marathon loop along the riverfront promenade with hydration stations, finisher medals, and post-race recovery lounge.',
    price: 900,
    availableSeats: 110,
  },
  {
    code: 'EVT-108',
    name: 'Chess Open',
    category: 'Sports',
    venue: 'Town Hall',
    description:
      'Six-round Swiss rapid tournament open to rated and unrated players, complete with live board commentary and grandmaster simul.',
    price: 1000,
    availableSeats: 120,
  },
  {
    code: 'EVT-109',
    name: 'Food Carnival',
    category: 'Festival',
    venue: 'Riverside Arena',
    description:
      'Thirty artisan kitchens, regional street-food pop-ups, live culinary demos, and sunset acoustic sets.',
    price: 1100,
    availableSeats: 130,
  },
  {
    code: 'EVT-110',
    name: 'Art Fair',
    category: 'Arts',
    venue: 'Town Hall',
    description:
      'Contemporary printmakers, ceramicists, and digital installation artists exhibiting original works with collector previews.',
    price: 1200,
    availableSeats: 140,
  },
];

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const attendeePassword = process.env.SEED_USER_PASSWORD;
  if (!adminPassword || adminPassword.length < 16 || adminPassword.length > 72) {
    throw new Error('Set SEED_ADMIN_PASSWORD to a unique local password between 16 and 72 characters.');
  }
  if (!attendeePassword || attendeePassword.length < 16 || attendeePassword.length > 72) {
    throw new Error('Set SEED_USER_PASSWORD to a unique local password between 16 and 72 characters.');
  }
  if (adminPassword === attendeePassword) {
    throw new Error('SEED_ADMIN_PASSWORD and SEED_USER_PASSWORD must be different.');
  }

  for (const [name, email, role] of [
    ['Admin', 'admin@example.com', 'ADMIN'],
    ['Asha', 'asha@example.com', 'USER'],
    ['Ravi', 'ravi@example.com', 'USER'],
  ] as const) {
    const password = await bcrypt.hash(role === 'ADMIN' ? adminPassword : attendeePassword, 10);
    await db.user.upsert({
      where: { email },
      update: { password },
      create: { name, email, role, password },
    });
  }

  for (const [i, item] of SEED_EVENTS.entries()) {
    await db.event.upsert({
      where: { code: item.code },
      update: {},
      create: {
        ...item,
        totalSeats: item.availableSeats,
        eventDate: new Date(Date.now() + (i + 7) * 86400000),
      },
    });
  }
}

main().finally(() => db.$disconnect());
