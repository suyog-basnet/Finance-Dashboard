# Migrations

`1797951246192-InitialSchema.ts` is the baseline migration generated from
`src/entities/*.ts`. It creates every table, enum, index, and foreign key the
backend needs, so a fresh database can be set up with:

```bash
npm run migration:run
npm run seed
```

`synchronize` is disabled — schema changes always go through migrations.

When you add or change an entity later, generate a **new** migration against
your database:

```bash
npm run migration:generate -- src/migrations/AddFeedbackEntity
npm run migration:run
```

Never edit an already-run migration file — create a new one instead, the same
way you'd never edit a past Git commit.
