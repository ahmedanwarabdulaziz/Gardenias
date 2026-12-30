// Set a new password for an admin account. You type it, so it is never saved
// to a file or shown to anyone else.
// Run with: node --env-file=.env.local scripts/reset-admin-password.mjs [email]
import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const { data: admins, error: adminError } = await supabase
  .from('profiles')
  .select('id')
  .eq('role', 'admin');
if (adminError) fail(`Could not read admin accounts: ${adminError.message}`);

const users = [];
for (const { id } of admins) {
  const { data, error } = await supabase.auth.admin.getUserById(id);
  if (error) fail(`Could not read an admin account: ${error.message}`);
  users.push(data.user);
}

console.log('Admin accounts:');
users.forEach((user) => console.log(`  ${user.email}`));

const email = process.argv[2] ?? (users.length === 1 ? users[0].email : undefined);
const user = users.find((candidate) => candidate.email === email);
if (!user) fail('Run again with one of the emails above at the end of the command.');

const input = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
// Show the question, but not what is typed.
let muted = false;
input._writeToOutput = (text) => {
  if (!muted) process.stdout.write(text);
};
const ask = (question) =>
  new Promise((resolve) => {
    muted = false;
    input.question(question, (answer) => {
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });

const password = await ask(`New password for ${user.email} (10+ characters, hidden): `);
const repeated = await ask('Type it again: ');
input.close();

if (password.length < 10) fail('Too short. Nothing changed.');
if (password !== repeated) fail('The two entries differ. Nothing changed.');

const { error } = await supabase.auth.admin.updateUserById(user.id, { password });
if (error) fail(`Password not changed: ${error.message}`);
console.log('Password changed. Sign in at /admin.');
