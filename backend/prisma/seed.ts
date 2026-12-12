import bcrypt from 'bcryptjs';
import { db } from '../src/db';

async function main() {
  // Local development credentials only
  const password = await bcrypt.hash('Passw0rd!', 10);
  for (const [name, email, role] of [['Admin', 'admin@example.com', 'ADMIN'], ['Asha', 'asha@example.com', 'USER'], ['Ravi', 'ravi@example.com', 'USER']] as const)
    await db.user.upsert({ where: { email }, update: {}, create: { name, email, role, password } });
  const names = ['Indie Nights', 'Jazz Evening', 'DevConf', 'AI Summit', 'Stand-up Special', 'Open Mic', 'City Marathon', 'Chess Open', 'Food Carnival', 'Art Fair'];
  const categories = ['Music', 'Music', 'Tech', 'Tech', 'Comedy', 'Comedy', 'Sports', 'Sports', 'Festival', 'Arts'];
  for (const [i, name] of names.entries()) {
    const code = `EVT-${101 + i}`;
    await db.event.upsert({ where: { code }, update: {}, create: {
      code, name, category: categories[i], venue: i % 2 ? 'Town Hall' : 'Riverside Arena',
      eventDate: new Date(Date.now() + (i + 7) * 86400000), price: 300 + i * 100, availableSeats: 50 + i * 10 } });
  }
}
main().finally(() => db.$disconnect());
