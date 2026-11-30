import { createInterface } from 'node:readline/promises'
import { db, hashPassword } from './db.mjs'

const [emailArg, passwordArg] = process.argv.slice(2)
let email = emailArg
let password = passwordArg

if (!email || !password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  email ||= await rl.question('Admin e-post: ')
  password ||= await rl.question('Lösenord (minst 10 tecken): ')
  rl.close()
}

email = email.trim().toLowerCase()
if (!email.includes('@') || password.length < 10) {
  console.error('Ogiltig e-post eller för kort lösenord (minst 10 tecken).')
  process.exit(1)
}

db.prepare(
  `INSERT INTO admins (email, password_hash) VALUES (?, ?)
   ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash`,
).run(email, hashPassword(password))
console.log(`Admin sparad: ${email}`)
