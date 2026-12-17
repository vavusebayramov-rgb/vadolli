import { createDataSource } from './data-source';

async function main() {
  const ds = createDataSource();
  await ds.initialize();
  const done = await ds.runMigrations({ transaction: 'each' });
  console.log(done.length ? `Tətbiq edildi: ${done.map((m) => m.name).join(', ')}` : 'Baza artıq aktualdır.');
  await ds.destroy();
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
