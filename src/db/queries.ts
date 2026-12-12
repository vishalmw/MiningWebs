import { and, count, desc, eq, gt, ilike, inArray, or, sql } from 'drizzle-orm';
import { createPool, db } from './index.js';
import {
  bookmarks,
  comments,
  communities,
  communityMembers,
  follows,
  jobApplications,
  jobs,
  likes,
  messages,
  notifications,
  posts,
  reports,
  skills,
  stories,
  users,
  userSkills,
} from './schema.js';

const AVATAR_ARJUN = '/src/assets/images/dev_avatar_arjun_1797096940490.jpg';
const AVATAR_PRIYA = '/src/assets/images/dev_avatar_priya_1797096941046.jpg';
const AVATAR_ROHAN = '/src/assets/images/dev_avatar_rohan_1797096941337.jpg';
const AVATAR_MEERA = '/src/assets/images/dev_avatar_meera_1797096943098.jpg';
const POST_DESK_IMG = '/src/assets/images/post_architecture_desk_1797096944540.jpg';
const COVER_STUDIO_IMG = '/src/assets/images/cover_developer_studio_1797096943097.jpg';

const INITIAL_SKILLS = [
  { name: 'Zoho CRM', category: 'Zoho Ecosystem' },
  { name: 'Zoho Creator', category: 'Zoho Ecosystem' },
  { name: 'Deluge', category: 'Zoho Ecosystem' },
  { name: 'Zoho Catalyst', category: 'Zoho Ecosystem' },
  { name: 'Zoho Books API', category: 'Zoho Ecosystem' },
  { name: 'Zoho Flow', category: 'Zoho Ecosystem' },
  { name: 'React', category: 'Frontend' },
  { name: 'TypeScript', category: 'Frontend' },
  { name: 'Next.js', category: 'Frontend' },
  { name: 'Node.js', category: 'Backend' },
  { name: 'PostgreSQL', category: 'Backend' },
  { name: 'Python', category: 'Backend' },
  { name: 'REST APIs', category: 'Integration' },
  { name: 'Webhooks', category: 'Integration' },
];

const BOOTSTRAP_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'member',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  full_name VARCHAR(150) NOT NULL,
  headline VARCHAR(250) NOT NULL DEFAULT 'Software Developer',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  location VARCHAR(150) NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  github_url TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  experience_years INTEGER NOT NULL DEFAULT 0,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  plan VARCHAR(30) NOT NULL DEFAULT 'free',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.skills (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  category VARCHAR(60) NOT NULL DEFAULT 'General'
);
CREATE TABLE IF NOT EXISTS public.user_skills (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS public.follows (
  id SERIAL PRIMARY KEY,
  follower_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  following_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.communities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category VARCHAR(60) NOT NULL,
  cover_url TEXT NOT NULL DEFAULT '',
  created_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.community_members (
  id SERIAL PRIMARY KEY,
  community_id INTEGER NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role VARCHAR(30) NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  community_id INTEGER REFERENCES public.communities(id) ON DELETE SET NULL,
  post_type VARCHAR(30) NOT NULL DEFAULT 'text',
  title VARCHAR(200) NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  code_snippet TEXT NOT NULL DEFAULT '',
  code_language VARCHAR(40) NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  visibility VARCHAR(30) NOT NULL DEFAULT 'public',
  status VARCHAR(30) NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.likes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.comments (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.stories (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  caption TEXT NOT NULL,
  code_snippet TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  accent_theme VARCHAR(30) NOT NULL DEFAULT 'slate',
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.jobs (
  id SERIAL PRIMARY KEY,
  posted_by INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_name VARCHAR(140) NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  skills_required TEXT NOT NULL,
  location VARCHAR(120) NOT NULL,
  employment_type VARCHAR(40) NOT NULL DEFAULT 'Full-time',
  salary_range VARCHAR(80) NOT NULL DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.job_applications (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  cover_note TEXT NOT NULL,
  portfolio_url TEXT NOT NULL DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.messages (
  id SERIAL PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.notifications (
  id SERIAL PRIMARY KEY,
  recipient_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  actor_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
  type VARCHAR(40) NOT NULL,
  entity_id INTEGER,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  reason VARCHAR(120) NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users(username);
CREATE UNIQUE INDEX IF NOT EXISTS uq_user_skills ON public.user_skills(user_id, skill_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_follows ON public.follows(follower_id, following_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_community_members ON public.community_members(community_id, user_id);
CREATE INDEX IF NOT EXISTS idx_posts_user_created ON public.posts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_status_created ON public.posts(status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_likes ON public.likes(user_id, post_id);
CREATE INDEX IF NOT EXISTS idx_comments_post ON public.comments(post_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_bookmarks ON public.bookmarks(user_id, post_id);
CREATE INDEX IF NOT EXISTS idx_stories_expiry ON public.stories(expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS uq_job_applications ON public.job_applications(job_id, user_id);
CREATE INDEX IF NOT EXISTS idx_messages_pair ON public.messages(sender_id, recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(recipient_id, is_read, created_at DESC);
`;

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      console.error('Lazy seed failed:', err);
      throw err;
    });
  }
  await seedPromise;
}

async function runSeedIfEmpty(): Promise<void> {
  const pool = createPool();
  await pool.query(BOOTSTRAP_SCHEMA_SQL);

  const [{ value: userTotal }] = await db.select({ value: count() }).from(users);
  if (Number(userTotal) > 0) {
    return;
  }

  // Seed skills
  await db.insert(skills).values(INITIAL_SKILLS).onConflictDoNothing();
  const allSkills = await db.select().from(skills);
  const skillIdByName = new Map(allSkills.map((s) => [s.name, s.id]));

  // Seed core community developers
  const seededUsers = await db
    .insert(users)
    .values([
      {
        uid: 'seed_arjun_zoho',
        username: 'arjun_zoho',
        email: 'arjun@miningwebs.dev',
        role: 'admin',
        status: 'active',
        fullName: 'Arjun Menon',
        headline: 'Principal Zoho CRM & Deluge Solution Architect',
        bio: 'Building enterprise Zoho One architectures, custom Catalyst microservices, and high-throughput Deluge workflows for SaaS teams across India and Europe.',
        avatarUrl: AVATAR_ARJUN,
        coverUrl: COVER_STUDIO_IMG,
        location: 'Bengaluru, India',
        websiteUrl: 'https://miningwebs.com',
        githubUrl: 'https://github.com/arjun-zoho',
        linkedinUrl: 'https://linkedin.com/in/arjun-menon-zoho',
        experienceYears: 9,
        isVerified: true,
        plan: 'pro',
      },
      {
        uid: 'seed_priya_dev',
        username: 'priya_dev',
        email: 'priya@miningwebs.dev',
        role: 'member',
        status: 'active',
        fullName: 'Priya Nair',
        headline: 'Full-Stack TypeScript Engineer & Technical Writer',
        bio: 'Bridging React frontends with Zoho Creator widgets and PostgreSQL backends. Writing weekly architectural deep dives on API rate limits and webhook resilience.',
        avatarUrl: AVATAR_PRIYA,
        coverUrl: COVER_STUDIO_IMG,
        location: 'Chennai, India',
        websiteUrl: 'https://priyanair.dev',
        githubUrl: 'https://github.com/priyanair-dev',
        linkedinUrl: 'https://linkedin.com/in/priyanair-eng',
        experienceYears: 6,
        isVerified: true,
        plan: 'pro',
      },
      {
        uid: 'seed_rohan_apis',
        username: 'rohan_apis',
        email: 'rohan@miningwebs.dev',
        role: 'moderator',
        status: 'active',
        fullName: 'Rohan Kulkarni',
        headline: 'Backend & ERP Integration Specialist (Zoho Books · Node.js)',
        bio: 'Specializing in bi-directional inventory and billing sync between Zoho Books, Stripe, and custom PostgreSQL ledgers.',
        avatarUrl: AVATAR_ROHAN,
        coverUrl: COVER_STUDIO_IMG,
        location: 'Pune, India',
        websiteUrl: 'https://rohankulkarni.io',
        githubUrl: 'https://github.com/rohan-apis',
        linkedinUrl: 'https://linkedin.com/in/rohan-kulkarni',
        experienceYears: 7,
        isVerified: true,
        plan: 'free',
      },
      {
        uid: 'seed_meera_talent',
        username: 'meera_talent',
        email: 'meera@miningwebs.dev',
        role: 'recruiter',
        status: 'active',
        fullName: 'Meera Iyer',
        headline: 'Engineering Hiring Partner · Zoho & Cloud Teams',
        bio: 'Connecting verified Zoho Creator, Deluge, and full-stack TypeScript engineers with product companies and boutique implementation partners.',
        avatarUrl: AVATAR_MEERA,
        coverUrl: COVER_STUDIO_IMG,
        location: 'Hyderabad, India',
        websiteUrl: 'https://veridiancloud.in',
        githubUrl: '',
        linkedinUrl: 'https://linkedin.com/in/meera-iyer-hiring',
        experienceYears: 8,
        isVerified: true,
        plan: 'business',
      },
    ])
    .onConflictDoNothing()
    .returning();

  if (seededUsers.length === 0) return;

  const userByUsername = new Map(seededUsers.map((u) => [u.username, u]));
  const arjun = userByUsername.get('arjun_zoho')!;
  const priya = userByUsername.get('priya_dev')!;
  const rohan = userByUsername.get('rohan_apis')!;
  const meera = userByUsername.get('meera_talent')!;

  // Assign skills
  const skillAssignments: { userId: number; skillId: number }[] = [];
  const assign = (userId: number, names: string[]) => {
    for (const name of names) {
      const sid = skillIdByName.get(name);
      if (sid) skillAssignments.push({ userId, skillId: sid });
    }
  };
  assign(arjun.id, ['Zoho CRM', 'Zoho Creator', 'Deluge', 'Zoho Catalyst', 'REST APIs']);
  assign(priya.id, ['React', 'TypeScript', 'Next.js', 'Zoho Creator', 'PostgreSQL']);
  assign(rohan.id, ['Node.js', 'PostgreSQL', 'Zoho Books API', 'Webhooks', 'REST APIs']);
  assign(meera.id, ['Zoho CRM', 'Zoho Flow', 'React', 'Node.js']);
  if (skillAssignments.length) {
    await db.insert(userSkills).values(skillAssignments).onConflictDoNothing();
  }

  // Seed follows
  await db
    .insert(follows)
    .values([
      { followerId: priya.id, followingId: arjun.id },
      { followerId: rohan.id, followingId: arjun.id },
      { followerId: meera.id, followingId: arjun.id },
      { followerId: arjun.id, followingId: priya.id },
      { followerId: rohan.id, followingId: priya.id },
      { followerId: arjun.id, followingId: rohan.id },
    ])
    .onConflictDoNothing();

  // Seed communities
  const seededCommunities = await db
    .insert(communities)
    .values([
      {
        name: 'Zoho Deluge & CRM Architecture',
        slug: 'zoho-deluge-crm',
        description:
          'Production patterns for Deluge functions, COQL queries, CRM blueprints, and enterprise API rate-limit handling.',
        category: 'Zoho Ecosystem',
        coverUrl: COVER_STUDIO_IMG,
        createdBy: arjun.id,
      },
      {
        name: 'Zoho Creator & Custom Widgets',
        slug: 'zoho-creator-widgets',
        description:
          'Building responsive React and TypeScript widgets embedded inside Zoho Creator apps with clean client-side state.',
        category: 'Zoho Ecosystem',
        coverUrl: POST_DESK_IMG,
        createdBy: priya.id,
      },
      {
        name: 'ERP, Webhooks & API Craft',
        slug: 'erp-webhooks-apis',
        description:
          'Idempotent webhook consumers, Zoho Books & Inventory sync pipelines, PostgreSQL ledgers, and background workers.',
        category: 'Backend & APIs',
        coverUrl: COVER_STUDIO_IMG,
        createdBy: rohan.id,
      },
      {
        name: 'Full-Stack React & Postgres Builders',
        slug: 'fullstack-react-postgres',
        description:
          'Type-safe full-stack engineering with React, TypeScript, Node.js, and PostgreSQL for independent SaaS products.',
        category: 'Full-Stack',
        coverUrl: POST_DESK_IMG,
        createdBy: priya.id,
      },
    ])
    .onConflictDoNothing()
    .returning();

  const commBySlug = new Map(seededCommunities.map((c) => [c.slug, c]));
  const delugeComm = commBySlug.get('zoho-deluge-crm');
  const creatorComm = commBySlug.get('zoho-creator-widgets');
  const erpComm = commBySlug.get('erp-webhooks-apis');

  if (delugeComm && creatorComm && erpComm) {
    await db
      .insert(communityMembers)
      .values([
        { communityId: delugeComm.id, userId: arjun.id, role: 'admin' },
        { communityId: delugeComm.id, userId: priya.id, role: 'member' },
        { communityId: delugeComm.id, userId: rohan.id, role: 'member' },
        { communityId: delugeComm.id, userId: meera.id, role: 'member' },
        { communityId: creatorComm.id, userId: priya.id, role: 'admin' },
        { communityId: creatorComm.id, userId: arjun.id, role: 'member' },
        { communityId: erpComm.id, userId: rohan.id, role: 'admin' },
        { communityId: erpComm.id, userId: arjun.id, role: 'member' },
      ])
      .onConflictDoNothing();
  }

  // Seed posts
  const seededPosts = await db
    .insert(posts)
    .values([
      {
        userId: arjun.id,
        communityId: delugeComm?.id ?? null,
        postType: 'code',
        title: 'Batching Zoho CRM COQL Queries to Cut Execution Time by 70%',
        content:
          'One of the most frequent bottlenecks I review in Zoho CRM implementations is calling getRecordById inside a Deluge loop. Switching to a single COQL query with an IN clause reduces API credit consumption dramatically and keeps custom functions well inside the 5,000-statement budget.',
        codeSnippet: `// Batch-fetch matching Deals via Zoho CRM COQL
dealIdsList = "(" + dealIds.toString() + ")";
queryMap = Map();
queryMap.put("select_query", "select id, Deal_Name, Stage, Amount from Deals where id in " + dealIdsList + " limit 200");

response = invokeurl
[
  url :"https://www.zohoapis.in/crm/v6/coql"
  type :POST
  parameters:queryMap.toString()
  connection:"zoho_crm_coql"
];

records = ifnull(response.get("data"), List());
info "Fetched " + records.size() + " deals in 1 API call";`,
        codeLanguage: 'deluge',
        mediaUrl: '',
        tags: 'zohocrm,deluge,coql,performance',
        status: 'published',
      },
      {
        userId: priya.id,
        communityId: creatorComm?.id ?? null,
        postType: 'article',
        title: 'Structuring Embedded React Widgets Inside Zoho Creator Without State Drift',
        content:
          'When embedding a React + TypeScript widget inside a Zoho Creator page, treat the Zoho SDK bridge as an explicit repository boundary. Normalize date formats and subform payloads at the edge so your UI components stay pure, testable, and portable if you later ship a standalone mobile app.',
        codeSnippet: '',
        codeLanguage: '',
        mediaUrl: POST_DESK_IMG,
        tags: 'zohocreator,react,typescript,architecture',
        status: 'published',
      },
      {
        userId: rohan.id,
        communityId: erpComm?.id ?? null,
        postType: 'code',
        title: 'Idempotent Zoho Books Invoice Sync With PostgreSQL Upsert',
        content:
          'Webhook deliveries can arrive twice during network retries. Storing the external invoice ID with a unique constraint in PostgreSQL lets your Node.js worker process duplicate Zoho Books webhooks safely without creating phantom ledger rows.',
        codeSnippet: `export async function syncZohoInvoice(payload: ZohoInvoiceWebhook) {
  return db
    .insert(invoices)
    .values({
      zohoInvoiceId: payload.invoice_id,
      customerId: payload.customer_id,
      totalPaise: Math.round(payload.total * 100),
      status: payload.status,
    })
    .onConflictDoUpdate({
      target: invoices.zohoInvoiceId,
      set: { status: payload.status, updatedAt: new Date() },
    })
    .returning();
}`,
        codeLanguage: 'typescript',
        mediaUrl: '',
        tags: 'zohobooks,postgresql,webhooks,nodejs',
        status: 'published',
      },
      {
        userId: meera.id,
        communityId: delugeComm?.id ?? null,
        postType: 'question',
        title: 'What separates a strong Senior Zoho Developer portfolio in 2026?',
        content:
          'Reviewing portfolios this quarter across 14 product teams: the candidates who stand out fastest always document one real architecture diagram, a before/after latency or API-credit breakdown, and a clean GitHub repository showing how they structure Catalyst functions or Deluge modules. What do you highlight first on your profile?',
        codeSnippet: '',
        codeLanguage: '',
        mediaUrl: '',
        tags: 'careers,zohodeveloper,portfolio,hiring',
        status: 'published',
      },
    ])
    .returning();

  // Seed likes & comments
  if (seededPosts.length >= 3) {
    await db
      .insert(likes)
      .values([
        { userId: priya.id, postId: seededPosts[0].id },
        { userId: rohan.id, postId: seededPosts[0].id },
        { userId: meera.id, postId: seededPosts[0].id },
        { userId: arjun.id, postId: seededPosts[1].id },
        { userId: rohan.id, postId: seededPosts[1].id },
        { userId: arjun.id, postId: seededPosts[2].id },
        { userId: priya.id, postId: seededPosts[2].id },
      ])
      .onConflictDoNothing();

    await db.insert(comments).values([
      {
        postId: seededPosts[0].id,
        userId: priya.id,
        content:
          'We applied this exact COQL pattern last sprint for a 12,000-deal migration—dropped nightly sync runtime from 19 minutes to under 3 minutes.',
      },
      {
        postId: seededPosts[0].id,
        userId: rohan.id,
        content:
          'Important edge case: remember to chunk dealIds into batches of 50 if you have long ID strings so the COQL criteria clause stays under the character limit.',
      },
      {
        postId: seededPosts[1].id,
        userId: arjun.id,
        content:
          'Keeping an explicit adapter around ZOHO.CREATOR.API also makes local unit testing dramatically cleaner.',
      },
    ]);
  }

  // Seed 24-hour developer stories
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db.insert(stories).values([
    {
      userId: arjun.id,
      caption: 'Shipping v2 of our Deluge COQL pagination helper today — cuts CRM API credits by 64%.',
      codeSnippet: 'select id, Stage from Deals where Modified_Time > "2026-12-01T00:00:00+05:30" limit 200 offset 0',
      mediaUrl: '',
      accentTheme: 'cobalt',
      expiresAt,
    },
    {
      userId: priya.id,
      caption: 'Morning desk setup before writing our guide on React 19 widgets inside Zoho Creator.',
      codeSnippet: '',
      mediaUrl: POST_DESK_IMG,
      accentTheme: 'slate',
      expiresAt,
    },
    {
      userId: rohan.id,
      caption: 'Zero duplicate invoices across 48,000 Zoho Books webhooks after switching to Postgres advisory locks.',
      codeSnippet: 'ON CONFLICT (zoho_invoice_id) DO UPDATE SET status = EXCLUDED.status;',
      mediaUrl: '',
      accentTheme: 'emerald',
      expiresAt,
    },
  ]);

  // Seed jobs
  await db.insert(jobs).values([
    {
      postedBy: meera.id,
      companyName: 'Veridian Cloud Systems',
      title: 'Senior Zoho CRM & Deluge Architect',
      description:
        'Lead multi-region Zoho One and Zoho Catalyst implementations for mid-market SaaS clients. You will design custom Deluge modules, COQL batch processors, and external REST integrations.',
      skillsRequired: 'Zoho CRM,Deluge,Zoho Catalyst,REST APIs',
      location: 'Bengaluru / Hybrid',
      employmentType: 'Full-time',
      salaryRange: '₹24L – ₹34L / yr',
      status: 'open',
    },
    {
      postedBy: meera.id,
      companyName: 'Kinetix ERP Labs',
      title: 'Zoho Creator & React Widget Engineer',
      description:
        'Build custom embedded TypeScript dashboards and interactive fulfillment portals inside Zoho Creator for logistics customers.',
      skillsRequired: 'Zoho Creator,React,TypeScript,Webhooks',
      location: 'Remote (India)',
      employmentType: 'Full-time',
      salaryRange: '₹16L – ₹22L / yr',
      status: 'open',
    },
    {
      postedBy: arjun.id,
      companyName: 'Northstar FinOps',
      title: 'Zoho Books & PostgreSQL Integration Consultant',
      description:
        '6-week contract to architect an automated billing reconciliation pipeline syncing Zoho Books, Razorpay webhooks, and an internal PostgreSQL data warehouse.',
      skillsRequired: 'Zoho Books API,Node.js,PostgreSQL,Webhooks',
      location: 'Remote',
      employmentType: 'Contract',
      salaryRange: '₹1.8L – ₹2.4L / mo',
      status: 'open',
    },
  ]);
}

function makeUsernameBase(email: string, displayName?: string): string {
  const source = (displayName || email.split('@')[0] || 'developer')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26);
  return source || 'dev';
}

export async function getOrCreateAppUser(decoded: {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}) {
  try {
    await ensureSeeded();

    const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
    if (existing.length > 0) {
      return existing[0];
    }

    const email = decoded.email ?? `${decoded.uid}@miningwebs.dev`;
    const fullName = decoded.name?.trim() || email.split('@')[0] || 'Developer';
    const base = makeUsernameBase(email, decoded.name);
    const suffix = decoded.uid.slice(-4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
    const username = `${base}_${suffix}`;

    // Grant admin role to configured platform owner email
    const adminEmail = (process.env['ADMIN_EMAIL'] || 'vishal07252@gmail.com').trim().toLowerCase();
    const isPlatformAdmin = email.toLowerCase() === adminEmail;

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        username,
        email,
        role: isPlatformAdmin ? 'admin' : 'member',
        status: 'active',
        fullName,
        headline: 'Zoho & Software Developer',
        bio: 'Building software and sharing technical learnings on MiningWebs.',
        avatarUrl: decoded.picture || '',
        coverUrl: COVER_STUDIO_IMG,
        location: 'India',
        isVerified: isPlatformAdmin,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to load user account. Please try again.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    await ensureSeeded();
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('getUserByUid failed:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function enrichUsers(userRows: (typeof users.$inferSelect)[], viewerId: number | null) {
  if (userRows.length === 0) return [];
  const ids = userRows.map((u) => u.id);

  const [skillLinks, followerCounts, followingCounts, postCounts, viewerFollows] = await Promise.all([
    db
      .select({ userId: userSkills.userId, skillName: skills.name })
      .from(userSkills)
      .innerJoin(skills, eq(userSkills.skillId, skills.id))
      .where(inArray(userSkills.userId, ids)),
    db
      .select({ userId: follows.followingId, total: count() })
      .from(follows)
      .where(inArray(follows.followingId, ids))
      .groupBy(follows.followingId),
    db
      .select({ userId: follows.followerId, total: count() })
      .from(follows)
      .where(inArray(follows.followerId, ids))
      .groupBy(follows.followerId),
    db
      .select({ userId: posts.userId, total: count() })
      .from(posts)
      .where(and(inArray(posts.userId, ids), eq(posts.status, 'published')))
      .groupBy(posts.userId),
    viewerId
      ? db
          .select({ followingId: follows.followingId })
          .from(follows)
          .where(and(eq(follows.followerId, viewerId), inArray(follows.followingId, ids)))
      : Promise.resolve([]),
  ]);

  const skillsMap = new Map<number, string[]>();
  for (const row of skillLinks) {
    const arr = skillsMap.get(row.userId) ?? [];
    arr.push(row.skillName);
    skillsMap.set(row.userId, arr);
  }
  const followerMap = new Map(followerCounts.map((r) => [r.userId, Number(r.total)]));
  const followingMap = new Map(followingCounts.map((r) => [r.userId, Number(r.total)]));
  const postMap = new Map(postCounts.map((r) => [r.userId, Number(r.total)]));
  const followingSet = new Set(viewerFollows.map((r) => r.followingId));

  return userRows.map((u) => ({
    id: u.id,
    uid: u.uid,
    username: u.username,
    role: u.role,
    status: u.status,
    fullName: u.fullName,
    headline: u.headline,
    bio: u.bio,
    avatarUrl: u.avatarUrl,
    coverUrl: u.coverUrl,
    location: u.location,
    websiteUrl: u.websiteUrl,
    githubUrl: u.githubUrl,
    linkedinUrl: u.linkedinUrl,
    experienceYears: u.experienceYears,
    isVerified: u.isVerified,
    plan: u.plan,
    createdAt: u.createdAt.toISOString(),
    skills: skillsMap.get(u.id) ?? [],
    followerCount: followerMap.get(u.id) ?? 0,
    followingCount: followingMap.get(u.id) ?? 0,
    postCount: postMap.get(u.id) ?? 0,
    isFollowing: followingSet.has(u.id),
  }));
}

export async function getFeedPosts(options: {
  viewerId: number | null;
  tab?: string;
  q?: string;
  communityId?: number | null;
  authorId?: number | null;
  tag?: string;
}) {
  try {
    await ensureSeeded();

    const conditions = [eq(posts.status, 'published')];

    if (options.communityId) {
      conditions.push(eq(posts.communityId, options.communityId));
    }
    if (options.authorId) {
      conditions.push(eq(posts.userId, options.authorId));
    }
    if (options.tag) {
      conditions.push(ilike(posts.tags, `%${options.tag}%`));
    }
    if (options.q && options.q.trim()) {
      const term = `%${options.q.trim()}%`;
      conditions.push(
        or(
          ilike(posts.title, term),
          ilike(posts.content, term),
          ilike(posts.tags, term),
          ilike(posts.codeSnippet, term),
        )!,
      );
    }

    if (options.tab === 'following') {
      if (!options.viewerId) return [];
      const myFollows = await db
        .select({ followingId: follows.followingId })
        .from(follows)
        .where(eq(follows.followerId, options.viewerId));
      const followedIds = myFollows.map((f) => f.followingId);
      if (followedIds.length === 0) return [];
      conditions.push(inArray(posts.userId, followedIds));
    }

    if (options.tab === 'bookmarks') {
      if (!options.viewerId) return [];
      const myBookmarks = await db
        .select({ postId: bookmarks.postId })
        .from(bookmarks)
        .where(eq(bookmarks.userId, options.viewerId));
      const bookmarkedIds = myBookmarks.map((b) => b.postId);
      if (bookmarkedIds.length === 0) return [];
      conditions.push(inArray(posts.id, bookmarkedIds));
    }

    const rows = await db
      .select({
        post: posts,
        author: {
          id: users.id,
          username: users.username,
          fullName: users.fullName,
          headline: users.headline,
          avatarUrl: users.avatarUrl,
          isVerified: users.isVerified,
          role: users.role,
        },
        communityName: communities.name,
        communitySlug: communities.slug,
      })
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .leftJoin(communities, eq(posts.communityId, communities.id))
      .where(and(...conditions))
      .orderBy(desc(posts.createdAt))
      .limit(50);

    if (rows.length === 0) return [];

    const postIds = rows.map((r) => r.post.id);
    const [likeCounts, commentCounts, myLikes, myBookmarks] = await Promise.all([
      db
        .select({ postId: likes.postId, total: count() })
        .from(likes)
        .where(inArray(likes.postId, postIds))
        .groupBy(likes.postId),
      db
        .select({ postId: comments.postId, total: count() })
        .from(comments)
        .where(inArray(comments.postId, postIds))
        .groupBy(comments.postId),
      options.viewerId
        ? db
            .select({ postId: likes.postId })
            .from(likes)
            .where(and(eq(likes.userId, options.viewerId), inArray(likes.postId, postIds)))
        : Promise.resolve([]),
      options.viewerId
        ? db
            .select({ postId: bookmarks.postId })
            .from(bookmarks)
            .where(and(eq(bookmarks.userId, options.viewerId), inArray(bookmarks.postId, postIds)))
        : Promise.resolve([]),
    ]);

    const likeMap = new Map(likeCounts.map((r) => [r.postId, Number(r.total)]));
    const commentMap = new Map(commentCounts.map((r) => [r.postId, Number(r.total)]));
    const myLikeSet = new Set(myLikes.map((r) => r.postId));
    const myBookmarkSet = new Set(myBookmarks.map((r) => r.postId));

    const enriched = rows.map((r) => ({
      id: r.post.id,
      userId: r.post.userId,
      communityId: r.post.communityId,
      communityName: r.communityName ?? null,
      communitySlug: r.communitySlug ?? null,
      postType: r.post.postType,
      title: r.post.title,
      content: r.post.content,
      codeSnippet: r.post.codeSnippet,
      codeLanguage: r.post.codeLanguage,
      mediaUrl: r.post.mediaUrl,
      tags: r.post.tags
        ? r.post.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      status: r.post.status,
      createdAt: r.post.createdAt.toISOString(),
      author: r.author,
      likeCount: likeMap.get(r.post.id) ?? 0,
      commentCount: commentMap.get(r.post.id) ?? 0,
      likedByMe: myLikeSet.has(r.post.id),
      bookmarkedByMe: myBookmarkSet.has(r.post.id),
    }));

    if (options.tab === 'trending') {
      enriched.sort((a, b) => b.likeCount * 2 + b.commentCount * 3 - (a.likeCount * 2 + a.commentCount * 3));
    }

    return enriched;
  } catch (error) {
    console.error('getFeedPosts failed:', error);
    throw new Error('Could not load feed posts.', { cause: error });
  }
}

export async function getActiveStories() {
  try {
    await ensureSeeded();
    const now = new Date();
    const rows = await db
      .select({
        story: stories,
        author: {
          id: users.id,
          username: users.username,
          fullName: users.fullName,
          headline: users.headline,
          avatarUrl: users.avatarUrl,
          isVerified: users.isVerified,
        },
      })
      .from(stories)
      .innerJoin(users, eq(stories.userId, users.id))
      .where(gt(stories.expiresAt, now))
      .orderBy(desc(stories.createdAt))
      .limit(20);

    return rows.map((r) => ({
      id: r.story.id,
      userId: r.story.userId,
      caption: r.story.caption,
      codeSnippet: r.story.codeSnippet,
      mediaUrl: r.story.mediaUrl,
      accentTheme: r.story.accentTheme,
      expiresAt: r.story.expiresAt.toISOString(),
      createdAt: r.story.createdAt.toISOString(),
      author: r.author,
    }));
  } catch (error) {
    console.error('getActiveStories failed:', error);
    throw new Error('Could not load stories.', { cause: error });
  }
}

export async function getCommunitiesList(viewerId: number | null) {
  try {
    await ensureSeeded();
    const rows = await db.select().from(communities).orderBy(desc(communities.createdAt));
    if (rows.length === 0) return [];
    const ids = rows.map((c) => c.id);

    const [memberCounts, postCounts, myMemberships] = await Promise.all([
      db
        .select({ communityId: communityMembers.communityId, total: count() })
        .from(communityMembers)
        .where(inArray(communityMembers.communityId, ids))
        .groupBy(communityMembers.communityId),
      db
        .select({ communityId: posts.communityId, total: count() })
        .from(posts)
        .where(and(inArray(posts.communityId, ids), eq(posts.status, 'published')))
        .groupBy(posts.communityId),
      viewerId
        ? db
            .select({ communityId: communityMembers.communityId })
            .from(communityMembers)
            .where(and(eq(communityMembers.userId, viewerId), inArray(communityMembers.communityId, ids)))
        : Promise.resolve([]),
    ]);

    const memberMap = new Map(memberCounts.map((r) => [r.communityId, Number(r.total)]));
    const postMap = new Map(postCounts.map((r) => [r.communityId!, Number(r.total)]));
    const memberSet = new Set(myMemberships.map((r) => r.communityId));

    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      category: c.category,
      coverUrl: c.coverUrl,
      memberCount: memberMap.get(c.id) ?? 0,
      postCount: postMap.get(c.id) ?? 0,
      isMember: memberSet.has(c.id),
      createdAt: c.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('getCommunitiesList failed:', error);
    throw new Error('Could not load communities.', { cause: error });
  }
}

export async function getJobsList(viewerId: number | null, employmentType?: string, q?: string) {
  try {
    await ensureSeeded();
    const conditions = [eq(jobs.status, 'open')];
    if (employmentType && employmentType !== 'All') {
      conditions.push(eq(jobs.employmentType, employmentType));
    }
    if (q && q.trim()) {
      const term = `%${q.trim()}%`;
      conditions.push(
        or(
          ilike(jobs.title, term),
          ilike(jobs.companyName, term),
          ilike(jobs.skillsRequired, term),
          ilike(jobs.location, term),
        )!,
      );
    }

    const rows = await db
      .select({
        job: jobs,
        posterName: users.fullName,
        posterUsername: users.username,
      })
      .from(jobs)
      .innerJoin(users, eq(jobs.postedBy, users.id))
      .where(and(...conditions))
      .orderBy(desc(jobs.createdAt))
      .limit(40);

    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.job.id);

    const [appCounts, myApps] = await Promise.all([
      db
        .select({ jobId: jobApplications.jobId, total: count() })
        .from(jobApplications)
        .where(inArray(jobApplications.jobId, ids))
        .groupBy(jobApplications.jobId),
      viewerId
        ? db
            .select({ jobId: jobApplications.jobId })
            .from(jobApplications)
            .where(and(eq(jobApplications.userId, viewerId), inArray(jobApplications.jobId, ids)))
        : Promise.resolve([]),
    ]);

    const appCountMap = new Map(appCounts.map((r) => [r.jobId, Number(r.total)]));
    const appliedSet = new Set(myApps.map((r) => r.jobId));

    return rows.map((r) => ({
      id: r.job.id,
      postedBy: r.job.postedBy,
      posterName: r.posterName,
      posterUsername: r.posterUsername,
      companyName: r.job.companyName,
      title: r.job.title,
      description: r.job.description,
      skillsRequired: r.job.skillsRequired
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      location: r.job.location,
      employmentType: r.job.employmentType,
      salaryRange: r.job.salaryRange,
      status: r.job.status,
      applicationCount: appCountMap.get(r.job.id) ?? 0,
      hasApplied: appliedSet.has(r.job.id),
      createdAt: r.job.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('getJobsList failed:', error);
    throw new Error('Could not load jobs.', { cause: error });
  }
}

export async function createNotification(params: {
  recipientId: number;
  actorId: number;
  type: string;
  entityId?: number | null;
  message: string;
}) {
  if (params.recipientId === params.actorId) return;
  try {
    await db.insert(notifications).values({
      recipientId: params.recipientId,
      actorId: params.actorId,
      type: params.type,
      entityId: params.entityId ?? null,
      message: params.message,
    });
  } catch (error) {
    console.error('Failed to insert notification:', error);
  }
}

export async function getAdminOverviewData() {
  try {
    await ensureSeeded();
    const [
      [{ value: totalUsers }],
      [{ value: verifiedUsers }],
      [{ value: totalPosts }],
      [{ value: totalCommunities }],
      [{ value: totalJobs }],
      [{ value: openReports }],
      allUsers,
      reportRows,
    ] = await Promise.all([
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(users).where(eq(users.isVerified, true)),
      db.select({ value: count() }).from(posts).where(eq(posts.status, 'published')),
      db.select({ value: count() }).from(communities),
      db.select({ value: count() }).from(jobs).where(eq(jobs.status, 'open')),
      db.select({ value: count() }).from(reports).where(eq(reports.status, 'open')),
      db.select().from(users).orderBy(desc(users.createdAt)).limit(50),
      db
        .select({
          id: reports.id,
          reason: reports.reason,
          details: reports.details,
          status: reports.status,
          createdAt: reports.createdAt,
          postId: reports.postId,
          reporterId: reports.reporterId,
          postContent: posts.content,
          postStatus: posts.status,
          postUserId: posts.userId,
        })
        .from(reports)
        .innerJoin(posts, eq(reports.postId, posts.id))
        .orderBy(desc(reports.createdAt))
        .limit(40),
    ]);

    const enrichedUsers = await enrichUsers(allUsers, null);
    const usernameById = new Map(allUsers.map((u) => [u.id, u.username]));

    return {
      metrics: {
        totalUsers: Number(totalUsers),
        verifiedUsers: Number(verifiedUsers),
        totalPosts: Number(totalPosts),
        totalCommunities: Number(totalCommunities),
        totalJobs: Number(totalJobs),
        openReports: Number(openReports),
      },
      users: enrichedUsers,
      reports: reportRows.map((r) => ({
        id: r.id,
        reason: r.reason,
        details: r.details,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
        reporterUsername: usernameById.get(r.reporterId) ?? 'member',
        postId: r.postId,
        postContent: r.postContent,
        postStatus: r.postStatus,
        postAuthorUsername: usernameById.get(r.postUserId) ?? 'member',
      })),
    };
  } catch (error) {
    console.error('getAdminOverviewData failed:', error);
    throw new Error('Failed to load admin overview.', { cause: error });
  }
}

export async function getMessageThreadsForUser(userId: number) {
  try {
    const allMsgs = await db
      .select()
      .from(messages)
      .where(or(eq(messages.senderId, userId), eq(messages.recipientId, userId)))
      .orderBy(desc(messages.createdAt))
      .limit(200);

    const partnerIds = new Set<number>();
    for (const m of allMsgs) {
      partnerIds.add(m.senderId === userId ? m.recipientId : m.senderId);
    }

    if (partnerIds.size === 0) return [];

    const partners = await db
      .select()
      .from(users)
      .where(inArray(users.id, Array.from(partnerIds)));
    const partnerMap = new Map(partners.map((p) => [p.id, p]));

    const threadsMap = new Map<
      number,
      { lastMessage: string; lastMessageAt: string; unreadCount: number }
    >();

    for (const m of allMsgs) {
      const partnerId = m.senderId === userId ? m.recipientId : m.senderId;
      const existing = threadsMap.get(partnerId);
      const isUnread = m.recipientId === userId && !m.isRead ? 1 : 0;
      if (!existing) {
        threadsMap.set(partnerId, {
          lastMessage: m.content,
          lastMessageAt: m.createdAt.toISOString(),
          unreadCount: isUnread,
        });
      } else {
        existing.unreadCount += isUnread;
      }
    }

    return Array.from(threadsMap.entries())
      .map(([partnerId, meta]) => {
        const p = partnerMap.get(partnerId);
        if (!p) return null;
        return {
          partner: {
            id: p.id,
            username: p.username,
            fullName: p.fullName,
            headline: p.headline,
            avatarUrl: p.avatarUrl,
            isVerified: p.isVerified,
          },
          ...meta,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  } catch (error) {
    console.error('getMessageThreadsForUser failed:', error);
    throw new Error('Could not load conversations.', { cause: error });
  }
}

export { sql };
