// backend/scripts/exportSeed.js
// Export SEMUA master data + konfigurasi + konten ke backend/seed/data.json
// (Updated: include ClinicService, Facility, CommunityClub, BankAccount, InsurancePartner, Room)
// Jalankan: docker compose exec backend node scripts/exportSeed.js

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const prisma = new PrismaClient();

const SEED_FILE = path.join(__dirname, '..', 'seed', 'data.json');

async function main() {
  const data = {
    hospitalInfo:         await prisma.hospitalInfo.findMany(),
    polyclinics:          await prisma.polyclinic.findMany({ orderBy: { code: 'asc' } }),
    specialists:          await prisma.specialist.findMany({ orderBy: { code: 'asc' } }),
    specialistCategories: await prisma.specialistCategory.findMany({ orderBy: { name: 'asc' } }),
    doctors:              await prisma.doctor.findMany({ orderBy: { id: 'asc' } }),
    rooms:                await prisma.room.findMany({ orderBy: { id: 'asc' } }),
    socialMedia:          await prisma.socialMedia.findMany(),
    announcements:        await prisma.announcement.findMany(),
    insurancePartners:    await prisma.insurancePartner.findMany({ orderBy: { name: 'asc' } }),
    bankAccounts:         await prisma.bankAccount.findMany({ orderBy: { bankName: 'asc' } }),
    articles:             await prisma.article.findMany({ orderBy: { createdAt: 'asc' } }),
    // ── Tabel baru (Meeting 6-7 Nov 2026) ──
    clinicServices:       await prisma.clinicService.findMany({ orderBy: { name: 'asc' } }),
    facilities:           await prisma.facility.findMany({ orderBy: { name: 'asc' } }),
    communityClubs:       await prisma.communityClub.findMany({ orderBy: { name: 'asc' } }),
    socialFeeds:          await prisma.socialFeed.findMany({ orderBy: { createdAt: 'asc' } }),
    adminUsers:           await prisma.adminUser.findMany({
      select: { id: true, email: true, name: true, role: true, permissions: true, createdAt: true }
      // passwordHash sengaja dikecualikan dari backup
    }),
  };

  fs.mkdirSync(path.dirname(SEED_FILE), { recursive: true });
  fs.writeFileSync(
    SEED_FILE,
    JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2),
    'utf8'
  );

  const summary = Object.entries(data).map(([k, v]) => `${k}: ${v.length}`).join(', ');
  const total = Object.values(data).reduce((s, a) => s + a.length, 0);
  console.log(`✅ Seed diexport: ${total} record → ${SEED_FILE}`);
  console.log(`   Detail: ${summary}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
