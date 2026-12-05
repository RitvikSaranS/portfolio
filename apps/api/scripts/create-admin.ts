/**
 * Creates the admin account, or updates it if the username exists.
 * There is no sign-up endpoint; this is the only way to create a user.
 *
 *   npm run admin:create -w api
 *
 * Asks for: username, password (backup sign-in, hidden), the Google email allowed
 * to sign in, and the email that receives sign-in alerts.
 */
import 'dotenv/config';
import { hash } from '@node-rs/argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { passwordPolicyError } from '@portfolio/shared';
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

const rl = createInterface({ input: stdin, output: stdout, terminal: true });

async function ask(question: string, { hidden = false, optional = false } = {}): Promise<string> {
  for (;;) {
    let answer: string;
    if (hidden) {
      // Print the prompt, then stop echoing what is typed.
      stdout.write(question);
      const output = rl as unknown as { _writeToOutput?: (text: string) => void };
      output._writeToOutput = () => {};
      answer = await rl.question('');
      delete output._writeToOutput;
      stdout.write('\n');
    } else {
      answer = await rl.question(question);
    }
    answer = answer.trim();
    if (answer || optional) return answer;
    console.log('  This is required.');
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function main(): Promise<void> {
  console.log('Create or update the admin account.\n');
  const username = (await ask('Username: ')).toLowerCase();

  let password = '';
  for (;;) {
    password = await ask('Password (16+ characters, hidden): ', { hidden: true });
    const error = passwordPolicyError(password, username);
    if (error) {
      console.log(`  ${error}.`);
      continue;
    }
    if ((await ask('Repeat password: ', { hidden: true })) === password) break;
    console.log('  The passwords did not match.');
  }

  let googleEmail = '';
  for (;;) {
    googleEmail = (
      await ask('Google email allowed to sign in (empty to skip): ', { optional: true })
    ).toLowerCase();
    if (!googleEmail || EMAIL.test(googleEmail)) break;
    console.log('  That does not look like an email address.');
  }

  let alertEmail = '';
  for (;;) {
    alertEmail = await ask(
      `Email for sign-in alerts${googleEmail ? ` (empty = ${googleEmail})` : ''}: `,
      {
        optional: Boolean(googleEmail),
      },
    );
    alertEmail ||= googleEmail;
    if (EMAIL.test(alertEmail)) break;
    console.log('  That does not look like an email address.');
  }

  const data = {
    email: alertEmail,
    passwordHash: await hash(password),
    googleEmail: googleEmail || null,
    failedLogins: 0,
    lastFailedAt: null,
    lockedUntil: null,
  };
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    // A changed Google email unlinks the old Google account; it links again on next sign-in.
    const relink = existing.googleEmail !== data.googleEmail ? { googleSub: null } : {};
    await prisma.user.update({ where: { username }, data: { ...data, ...relink } });
    await prisma.session.deleteMany({ where: { userId: existing.id } });
    console.log(`\nUpdated "${username}" and signed out its sessions.`);
  } else {
    await prisma.user.create({ data: { username, ...data } });
    console.log(`\nCreated "${username}".`);
  }
  console.log('Sign in at /admin/login.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
