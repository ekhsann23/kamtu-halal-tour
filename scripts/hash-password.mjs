// Membuat hash kata sandi untuk LOCAL_ADMIN_PASSWORD_HASH (mode lokal).
// Pakai: npm run hash-password -- "kata-sandi-anda"
import { randomBytes, scryptSync } from "node:crypto";

const pw = process.argv[2];
if (!pw || pw.length < 10) {
  console.error('Gunakan: npm run hash-password -- "kata sandi minimal 10 karakter"');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(pw, salt, 64);
console.log(`scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
console.log("\nSalin baris di atas ke LOCAL_ADMIN_PASSWORD_HASH di .env.local.");
