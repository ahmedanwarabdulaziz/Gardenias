// One-off: create the first real admin account in Supabase Auth and mark
// its profile row as role='admin'.
// Run with: node --env-file=.env.local scripts/seed-admin.mjs
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';

const email = process.argv[2] || 'ahmedanwarabdulaziz@gmail.com';
const password = process.argv[3] || randomBytes(9).toString('base64url');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});

if (error) {
  console.error('Failed to create user:', error.message);
  process.exit(1);
}

const { error: profileError } = await supabase
  .from('profiles')
  .update({ role: 'admin' })
  .eq('id', data.user.id);

if (profileError) {
  console.error('User created but failed to set role=admin:', profileError.message);
  process.exit(1);
}

console.log('Admin account created:');
console.log('  email:   ', email);
console.log('  password:', password);
console.log('Change this password after your first login.');
