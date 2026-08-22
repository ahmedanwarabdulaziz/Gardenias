// One-time, re-runnable migration: Firestore -> Postgres (Supabase) + R2.
// Run with: node --env-file=.env.local scripts/migrate-to-supabase.mjs
//
// Firestore document IDs are not valid UUIDs, so this script mints new
// UUIDs for every row and keeps in-memory maps (old Firestore ID -> new
// UUID) to translate cross-references (services.categoryId,
// services.practitioners[]) as it goes. Safe to re-run: every write is an
// upsert keyed by a natural key (categories/services by slug, staff by
// email) so re-running won't create duplicates, it'll just refresh rows
// and re-upload images. social_media has no natural key, so that one is
// migrated as delete-all-then-insert instead.

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createClient } from '@supabase/supabase-js';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { randomUUID } from 'crypto';

const firebaseApp =
  getApps().length === 0
    ? initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      })
    : getApps()[0];
const firestore = getFirestore(firebaseApp);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const r2 = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

async function uploadToR2(key, buffer, contentType) {
  await r2.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${key}`;
}

function generateSlug(name) {
  return (name || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

async function migrateImage(dataUrl, folder, id, field, maxWidth) {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl || null;
  try {
    const base64 = dataUrl.split(',')[1];
    const buffer = Buffer.from(base64, 'base64');
    const resized = await sharp(buffer)
      .resize({ width: maxWidth, withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
    const key = `${folder}/${id}/${field}-${randomUUID()}.jpg`;
    return await uploadToR2(key, resized, 'image/jpeg');
  } catch (err) {
    console.error(`    image upload failed for ${folder}/${id}/${field}:`, err.message);
    return null;
  }
}

async function migrateCategories() {
  const snap = await firestore.collection('categories').get();
  console.log(`Categories: ${snap.size} found`);
  const idMap = new Map();

  for (const doc of snap.docs) {
    const data = doc.data();
    const folderId = doc.id; // stable key for R2 paths only — NOT the DB row id

    const [icon_url, cover_image_url, card_banner_url] = await Promise.all([
      migrateImage(data.icon, 'categories', folderId, 'icon', 600),
      migrateImage(data.coverImage, 'categories', folderId, 'cover-image', 1200),
      migrateImage(data.cardBanner, 'categories', folderId, 'card-banner', 1200),
    ]);

    // Deliberately no `id` in the payload: on INSERT it defaults via
    // gen_random_uuid(), and on UPDATE (conflict match) it's left alone —
    // sending a fresh random id every run would silently rewrite the PK
    // out from under any existing foreign keys pointing at it.
    const { data: row, error } = await supabase
      .from('categories')
      .upsert(
        {
          name: data.name,
          short_description: data.shortDescription,
          full_description: data.fullDescription,
          is_active: data.isActive ?? true,
          icon_url,
          cover_image_url,
          card_banner_url,
          accent_color: data.accentColor || '#008d80',
          display_order: data.displayOrder || 0,
          seo_title: data.seoTitle,
          seo_description: data.seoDescription,
          slug: data.slug || generateSlug(data.name),
          notes: data.notes,
        },
        { onConflict: 'slug' }
      )
      .select('id')
      .single();

    if (error) {
      console.log(`  ✗ ${data.name}: ${error.message}`);
      continue;
    }
    idMap.set(doc.id, row.id);
    console.log(`  ✓ ${data.name}`);
  }

  return idMap;
}

async function migrateStaff() {
  const snap = await firestore.collection('staff').get();
  console.log(`Staff: ${snap.size} found`);
  const idMap = new Map();

  for (const doc of snap.docs) {
    const data = doc.data();
    const folderId = doc.id; // stable key for R2 paths only — NOT the DB row id

    const [picture_url, hero_image_url] = await Promise.all([
      migrateImage(data.picture, 'staff', folderId, 'picture', 400),
      migrateImage(data.heroImage, 'staff', folderId, 'hero-image', 1600),
    ]);

    const { data: row, error } = await supabase
      .from('staff')
      .upsert(
        {
          name: data.name,
          slug: data.slug || generateSlug(data.name),
          email: data.email,
          phone: data.phone,
          title: data.title,
          picture_url,
          hero_image_url,
          short_description: data.shortDescription,
          corporate_name: data.corporateName,
          address: data.address,
          is_active: data.isActive ?? true,
          display_order: data.order || 0,
          short_bio: data.shortBio,
          full_biography: data.fullBiography,
          credentials: data.credentials,
          areas_of_specialization: data.areasOfSpecialization,
          years_of_experience: data.yearsOfExperience,
          spoken_languages: data.spokenLanguages,
          education: data.education,
          associations: data.associations,
          booking_link: data.bookingLink,
          square_team_member_id: data.squareTeamMemberId,
        },
        { onConflict: 'email' }
      )
      .select('id')
      .single();

    if (error) {
      console.log(`  ✗ ${data.name}: ${error.message}`);
      continue;
    }
    idMap.set(doc.id, row.id);
    console.log(`  ✓ ${data.name}`);
  }

  return idMap;
}

async function migrateServices(categoryIdMap, staffIdMap) {
  const snap = await firestore.collection('services').get();
  console.log(`Services: ${snap.size} found`);

  for (const doc of snap.docs) {
    const data = doc.data();
    const folderId = doc.id; // stable key for R2 paths only — NOT the DB row id

    const [hero_image_url, icon_url, gallery_image_urls] = await Promise.all([
      migrateImage(data.heroImage, 'services', folderId, 'hero-image', 1920),
      migrateImage(data.icon, 'services', folderId, 'icon', 600),
      Promise.all(
        (data.galleryImages || []).map((img, i) => migrateImage(img, 'services', folderId, `gallery-${i}`, 800))
      ),
    ]);

    const categoryId = categoryIdMap.get(data.categoryId) || null;
    if (data.categoryId && !categoryId) {
      console.warn(`    ! service "${data.name}" references unknown category ${data.categoryId}`);
    }

    const { data: row, error } = await supabase
      .from('services')
      .upsert(
      {
        name: data.name,
        short_description: data.shortDescription,
        full_description: data.fullDescription,
        category_id: categoryId,
        is_active: data.isActive ?? true,
        session_durations: data.sessionDurations || [],
        tax_type: data.taxType || 'non-taxable',
        buffer_time: data.bufferTime,
        package_options: data.packageOptions,
        special_offer: data.specialOffer,
        who_its_for: data.whoItsFor,
        common_conditions: data.commonConditions,
        expected_benefits: data.expectedBenefits,
        contraindications: data.contraindications,
        when_to_see_doctor: data.whenToSeeDoctor,
        first_visit_overview: data.firstVisitOverview,
        what_to_wear: data.whatToWear,
        aftercare_advice: data.aftercareAdvice,
        hero_image_url,
        gallery_image_urls: gallery_image_urls.filter(Boolean),
        icon_url,
        video_link: data.videoLink,
        booking_link: data.bookingLink,
        pre_booking_note: data.preBookingNote,
        post_booking_instructions: data.postBookingInstructions,
        square_item_id: data.squareMapping?.squareItemId || null,
        square_item_name: data.squareMapping?.squareItemName || null,
        square_variations: data.squareMapping?.variations || null,
        seo_title: data.seoTitle,
        seo_description: data.seoDescription,
        keywords: data.keywords,
        slug: data.slug || generateSlug(data.name),
        insurance_coverage: data.insuranceCoverage ?? false,
        insurance_notes: data.insuranceNotes,
        direct_billing: data.directBilling ?? false,
        cancellation_policy: data.cancellationPolicy,
        internal_notes: data.internalNotes,
        display_order: data.displayOrder || 0,
      },
      { onConflict: 'slug' }
      )
      .select('id')
      .single();

    if (error) {
      console.log(`  ✗ ${data.name}: ${error.message}`);
      continue;
    }

    const id = row.id;
    const practitionerIds = (data.practitioners || [])
      .map((firestoreStaffId) => staffIdMap.get(firestoreStaffId))
      .filter(Boolean);

    await supabase.from('service_staff').delete().eq('service_id', id);
    if (practitionerIds.length > 0) {
      const { error: linkError } = await supabase
        .from('service_staff')
        .insert(practitionerIds.map((staffId) => ({ service_id: id, staff_id: staffId })));
      if (linkError) console.log(`    ✗ practitioners for ${data.name}: ${linkError.message}`);
    }

    console.log(`  ✓ ${data.name} (${practitionerIds.length} practitioner links)`);
  }
}

async function migrateSocialMedia() {
  const snap = await firestore.collection('socialMedia').get();
  console.log(`Social media: ${snap.size} found`);

  // No natural key on this table, so re-running replaces the full set
  // instead of upserting row by row.
  await supabase.from('social_media').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  for (const doc of snap.docs) {
    const data = doc.data();
    const { error } = await supabase.from('social_media').insert({
      id: randomUUID(),
      name: data.name,
      platform: data.platform,
      url: data.url,
      is_enabled: data.isEnabled ?? true,
      display_order: data.displayOrder || 0,
    });
    console.log(error ? `  ✗ ${data.name}: ${error.message}` : `  ✓ ${data.name}`);
  }
}

async function migrateSeoSettings() {
  const snap = await firestore.collection('seoSettings').doc('global').get();
  if (!snap.exists) {
    console.log('SEO settings: no document found, skipping');
    return;
  }
  const data = snap.data();
  const { error } = await supabase.from('seo_settings').upsert({
    id: 1,
    site_name: data.siteName,
    site_description: data.siteDescription,
    site_keywords: data.siteKeywords,
    default_og_image_url: data.defaultOgImage,
    facebook_url: data.facebookUrl,
    twitter_url: data.twitterUrl,
    instagram_url: data.instagramUrl,
    linkedin_url: data.linkedinUrl,
    google_verification: data.googleVerification,
    bing_verification: data.bingVerification,
    yandex_verification: data.yandexVerification,
    business_hours: data.businessHours,
    google_analytics_id: data.googleAnalyticsId,
    google_tag_manager_id: data.googleTagManagerId,
    facebook_pixel_id: data.facebookPixelId,
  });
  console.log(error ? `SEO settings: ✗ ${error.message}` : 'SEO settings: ✓');
}

async function main() {
  console.log('Starting Firestore -> Supabase + R2 migration...\n');

  const categoryIdMap = await migrateCategories();
  console.log('');
  const staffIdMap = await migrateStaff();
  console.log('');
  await migrateServices(categoryIdMap, staffIdMap);
  console.log('');
  await migrateSocialMedia();
  console.log('');
  await migrateSeoSettings();

  console.log('\nDone.');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
