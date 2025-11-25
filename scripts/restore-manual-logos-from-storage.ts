// scripts/restore-manual-logos-from-storage.ts
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { Client as PgClient } from 'pg';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const DATABASE_URL = process.env.DATABASE_URL!; // postgres wa.pro

const BUCKET = 'company-logos';

async function main() {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const pg = new PgClient({ connectionString: DATABASE_URL });
  await pg.connect();

  console.log('🔎 Load all companies...');
  const { rows: companies } = await pg.query<{
    id: string;
    slug: string;
    name: string;
    logo_url: string | null;
  }>('select id, slug, name, logo_url from companies');

  // TODO: SESUAIKAN PATTERN OBJECT DI BUCKET LO
  //
  // Misal lo dulu simpan pakai path: "<companyId>.png" atau "<companyId>/<anything>"
  // Kita list semua object lalu group by companyId.

  console.log('📦 List objects from Supabase bucket...');
  const allObjects: { name: string }[] = [];

  let page = 0;
  // Supabase v2: list with pagination (folder "" = root)
  while (true) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list('', { limit: 1000, offset: page * 1000 });

    if (error) throw error;
    if (!data || data.length === 0) break;

    allObjects.push(...data.map((d) => ({ name: d.name })));
    if (data.length < 1000) break;
    page++;
  }

  console.log(`📂 Found ${allObjects.length} objects in bucket ${BUCKET}`);

  // Contoh asumsi: nama file = "<companyId>.png" atau "<companyId>.webp"
  // Kalau pattern lo beda, EDIT bagian ini aja.
  const objectByCompanyId = new Map<string, string>();

  for (const obj of allObjects) {
    // Contoh: "f17eeb01-963e-4203-b013-19ceba37ddcb.png"
    const [maybeCompanyId] = obj.name.split('.');
    if (!maybeCompanyId) continue;

    objectByCompanyId.set(maybeCompanyId, obj.name);
  }

  let updated = 0;
  for (const company of companies) {
    const objName = objectByCompanyId.get(company.id);
    if (!objName) continue; // nggak ada file di bucket buat company ini

    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${objName}`;

    // Kalau sudah pakai Supabase URL & guard baru, skip aja
    if (company.logo_url && company.logo_url.includes('/storage/v1/object/public/company-logos/')) {
      continue;
    }

    console.log(`✅ Restore ${company.name} → ${publicUrl}`);
    await pg.query(
      'update companies set logo_url = $1, logo_status = $2, logo_source = $3 where id = $4',
      [publicUrl, 'ok', 'supabase_manual', company.id],
    );
    updated++;
  }

  console.log(`🎉 Done. Restored ${updated} companies from Supabase bucket.`);
  await pg.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
