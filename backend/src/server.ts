import 'dotenv/config';
import { app } from './app';
import { secret } from './http';

secret();
const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`API on http://localhost:${port}`));
