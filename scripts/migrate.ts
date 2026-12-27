/** `npm run db:migrate` — apply ./drizzle migrations to DATABASE_URL (or local PGlite). */
import { connect } from "../src/db/connect";

connect({ migrate: true })
  .then(async ({ close }) => {
    console.log("✓ Migrations applied");
    await close();
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
