import { createDataSource } from '../database/data-source';
import { User } from '../modules/users/user.entity';

/** İstifadə: npm run moderator:grant -- <hesab_adı>  |  npm run moderator:revoke -- <hesab_adı> */
async function main() {
  const [action, username] = process.argv.slice(2);
  if (!['grant', 'revoke'].includes(action) || !username) {
    console.error('İstifadə: npm run moderator:grant -- HESAB_ADI');
    process.exit(2);
  }
  const ds = createDataSource();
  await ds.initialize();
  const res = await ds.getRepository(User).update(
    { username: username.toLowerCase() },
    { role: action === 'grant' ? 'moderator' : 'user' },
  );
  await ds.destroy();
  if (!res.affected) {
    console.error('Belə hesab yoxdur. Əvvəl tətbiqdə hesabı yarat.');
    process.exit(1);
  }
  console.log(action === 'grant' ? `${username}: moderator icazəsi verildi.` : `${username}: moderator icazəsi geri alındı.`);
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
