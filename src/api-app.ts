import express from 'express';
import { z } from 'zod';
import { and, asc, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from './db/index.js';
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
} from './db/schema.js';
import {
  createNotification,
  enrichUsers,
  ensureSeeded,
  getActiveStories,
  getAdminOverviewData,
  getCommunitiesList,
  getFeedPosts,
  getJobsList,
  getMessageThreadsForUser,
  getOrCreateAppUser,
  getUserByUid,
} from './db/queries.js';
import { optionalAuth, requireAuth, type AuthRequest } from './middleware/auth.js';

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with https:// or http://' },
  );

const safeMediaUrlSchema = z
  .string()
  .trim()
  .max(2_500_000)
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/src/assets/')) return true;
      if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val)) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Unsupported media URL or image format.' },
  );

async function resolveViewerId(req: AuthRequest): Promise<number | null> {
  if (!req.user?.uid) return null;
  const u = await getUserByUid(req.user.uid);
  return u?.id ?? null;
}

export function createApiApp() {
  const app = express();

  // Restore original /api/<subpath> when Vercel rewrites /api/(.*) -> /api/index?__path=$1
  app.use((req, _res, next) => {
    const rawUrl = req.url || '/';
    if (rawUrl.includes('__path=')) {
      const parsed = new URL(rawUrl, 'http://localhost');
      const forwardedPath = parsed.searchParams.get('__path');
      if (forwardedPath !== null) {
        parsed.searchParams.delete('__path');
        const cleanPath = forwardedPath.replace(/^\/+/, '');
        const qs = parsed.searchParams.toString();
        req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
      }
    }
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  app.get(['/api', '/api/index', '/api/health'], async (req, res) => {
    if (req.query.db === '1') {
      try {
        await ensureSeeded();
        res.json({ status: 'ok', service: 'MiningWebs API', db: 'connected' });
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : 'UNKNOWN';
        res.status(500).json({ status: 'error', service: 'MiningWebs API', db: 'failed', code });
      }
      return;
    }
    res.json({ status: 'ok', service: 'MiningWebs API' });
  });

  // ---------- AUTH & PROFILE ----------
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const appUser = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const [enriched] = await enrichUsers([appUser], appUser.id);
      res.json({ user: { ...enriched, email: appUser.email } });
    } catch (error: unknown) {
      console.error('GET /api/me error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load profile' });
    }
  });

  const updateProfileSchema = z.object({
    fullName: z.string().trim().min(2).max(150),
    username: z
      .string()
      .trim()
      .min(3)
      .max(50)
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only use letters, numbers, and underscores'),
    headline: z.string().trim().max(250).optional().default(''),
    bio: z.string().trim().max(1500).optional().default(''),
    location: z.string().trim().max(150).optional().default(''),
    websiteUrl: safeHttpUrlSchema.optional().default(''),
    githubUrl: safeHttpUrlSchema.optional().default(''),
    linkedinUrl: safeHttpUrlSchema.optional().default(''),
    experienceYears: z.number().int().min(0).max(50).optional().default(0),
    plan: z.enum(['free', 'pro', 'business']).optional(),
    role: z.enum(['member', 'recruiter']).optional(),
    skills: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
  });

  app.put('/api/users/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile payload' });
        return;
      }

      const current = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });

      const data = parsed.data;
      const lowerUsername = data.username.toLowerCase();

      if (lowerUsername !== current.username) {
        const taken = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.username, lowerUsername))
          .limit(1);
        if (taken.length > 0 && taken[0].id !== current.id) {
          res.status(409).json({ error: 'That username is already taken.' });
          return;
        }
      }

      const updateValues: Partial<typeof users.$inferInsert> = {
        fullName: data.fullName,
        username: lowerUsername,
        headline: data.headline,
        bio: data.bio,
        location: data.location,
        websiteUrl: data.websiteUrl,
        githubUrl: data.githubUrl,
        linkedinUrl: data.linkedinUrl,
        experienceYears: data.experienceYears,
        updatedAt: new Date(),
      };
      if (data.plan) updateValues.plan = data.plan;
      if (data.role && current.role !== 'admin' && current.role !== 'moderator') {
        updateValues.role = data.role;
      }

      const [updated] = await db
        .update(users)
        .set(updateValues)
        .where(eq(users.id, current.id))
        .returning();

      if (data.skills) {
        await db.delete(userSkills).where(eq(userSkills.userId, current.id));
        for (const skillName of data.skills) {
          await db
            .insert(skills)
            .values({ name: skillName, category: 'Developer' })
            .onConflictDoNothing();
          const [skillRow] = await db
            .select()
            .from(skills)
            .where(eq(skills.name, skillName))
            .limit(1);
          if (skillRow) {
            await db
              .insert(userSkills)
              .values({ userId: current.id, skillId: skillRow.id })
              .onConflictDoNothing();
          }
        }
      }

      const [enriched] = await enrichUsers([updated], current.id);
      res.json({ user: { ...enriched, email: updated.email } });
    } catch (error: unknown) {
      console.error('PUT /api/users/me error:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.get('/api/skills', async (_req, res) => {
    try {
      await ensureSeeded();
      const rows = await db.select().from(skills).orderBy(asc(skills.category), asc(skills.name));
      res.json({ skills: rows });
    } catch (error) {
      console.error('GET /api/skills error:', error);
      res.status(500).json({ error: 'Could not load skills.' });
    }
  });

  // ---------- DEVELOPER DIRECTORY & PROFILES ----------
  app.get('/api/users', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const viewerId = await resolveViewerId(req);
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

      const rows = q
        ? await db
            .select()
            .from(users)
            .where(
              and(
                eq(users.status, 'active'),
                or(
                  ilike(users.fullName, `%${q}%`),
                  ilike(users.username, `%${q}%`),
                  ilike(users.headline, `%${q}%`),
                  ilike(users.bio, `%${q}%`),
                ),
              ),
            )
            .orderBy(desc(users.isVerified), desc(users.createdAt))
            .limit(30)
        : await db
            .select()
            .from(users)
            .where(eq(users.status, 'active'))
            .orderBy(desc(users.isVerified), desc(users.createdAt))
            .limit(30);

      const enriched = await enrichUsers(rows, viewerId);
      res.json({ users: enriched });
    } catch (error) {
      console.error('GET /api/users error:', error);
      res.status(500).json({ error: 'Failed to load developers.' });
    }
  });

  app.get('/api/users/:username', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const viewerId = await resolveViewerId(req);
      const username = req.params.username.toLowerCase();
      const rows = await db.select().from(users).where(eq(users.username, username)).limit(1);
      if (rows.length === 0) {
        res.status(404).json({ error: 'Developer profile not found.' });
        return;
      }
      const [profile] = await enrichUsers(rows, viewerId);
      const authoredPosts = await getFeedPosts({ viewerId, authorId: rows[0].id });
      res.json({ profile, posts: authoredPosts });
    } catch (error) {
      console.error('GET /api/users/:username error:', error);
      res.status(500).json({ error: 'Failed to load developer profile.' });
    }
  });

  app.post('/api/users/:id/follow', requireAuth, async (req: AuthRequest, res) => {
    try {
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId)) {
        res.status(400).json({ error: 'Invalid developer ID.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      if (me.id === targetId) {
        res.status(400).json({ error: 'You cannot follow yourself.' });
        return;
      }

      const existing = await db
        .select()
        .from(follows)
        .where(and(eq(follows.followerId, me.id), eq(follows.followingId, targetId)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(follows).where(eq(follows.id, existing[0].id));
        res.json({ following: false });
        return;
      }

      await db.insert(follows).values({ followerId: me.id, followingId: targetId });
      await createNotification({
        recipientId: targetId,
        actorId: me.id,
        type: 'follow',
        entityId: me.id,
        message: `${me.fullName} started following you.`,
      });
      res.json({ following: true });
    } catch (error) {
      console.error('POST /api/users/:id/follow error:', error);
      res.status(500).json({ error: 'Failed to update follow status.' });
    }
  });

  // ---------- FEED & POSTS ----------
  app.get('/api/feed', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const viewerId = await resolveViewerId(req);
      const tab = typeof req.query.tab === 'string' ? req.query.tab : 'for-you';
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const tag = typeof req.query.tag === 'string' ? req.query.tag : '';
      const communityId = req.query.communityId ? Number(req.query.communityId) : null;

      const feed = await getFeedPosts({
        viewerId,
        tab,
        q,
        tag,
        communityId: Number.isInteger(communityId) ? communityId : null,
      });
      res.json({ posts: feed });
    } catch (error) {
      console.error('GET /api/feed error:', error);
      res.status(500).json({ error: 'Failed to load feed.' });
    }
  });

  const createPostSchema = z.object({
    postType: z.enum(['text', 'code', 'article', 'image', 'question']).default('text'),
    title: z.string().trim().max(200).optional().default(''),
    content: z.string().trim().min(2, 'Post content is required').max(5000),
    codeSnippet: z.string().max(8000).optional().default(''),
    codeLanguage: z.string().trim().max(40).optional().default(''),
    mediaUrl: safeMediaUrlSchema.optional().default(''),
    tags: z.string().trim().max(300).optional().default(''),
    communityId: z.number().int().nullable().optional().default(null),
  });

  app.post('/api/posts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = createPostSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid post payload' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      if (me.status === 'suspended') {
        res.status(403).json({ error: 'Account is suspended from publishing.' });
        return;
      }

      const d = parsed.data;
      const cleanTags = d.tags
        .split(',')
        .map((t) => t.replace(/^#/, '').trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 6)
        .join(',');

      const [created] = await db
        .insert(posts)
        .values({
          userId: me.id,
          communityId: d.communityId,
          postType: d.postType,
          title: d.title,
          content: d.content,
          codeSnippet: d.codeSnippet,
          codeLanguage: d.codeLanguage,
          mediaUrl: d.mediaUrl,
          tags: cleanTags,
          status: 'published',
        })
        .returning();

      const feed = await getFeedPosts({ viewerId: me.id, authorId: me.id });
      const post = feed.find((p) => p.id === created.id) ?? null;
      res.status(201).json({ post });
    } catch (error) {
      console.error('POST /api/posts error:', error);
      res.status(500).json({ error: 'Failed to publish post.' });
    }
  });

  app.delete('/api/posts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId)) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const [target] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
      if (!target) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      if (target.userId !== me.id && me.role !== 'admin' && me.role !== 'moderator') {
        res.status(403).json({ error: 'You can only delete your own posts.' });
        return;
      }
      await db.update(posts).set({ status: 'deleted', updatedAt: new Date() }).where(eq(posts.id, postId));
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE /api/posts/:id error:', error);
      res.status(500).json({ error: 'Failed to delete post.' });
    }
  });

  app.post('/api/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId)) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const [targetPost] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
      if (!targetPost) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }

      const existing = await db
        .select()
        .from(likes)
        .where(and(eq(likes.userId, me.id), eq(likes.postId, postId)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(likes).where(eq(likes.id, existing[0].id));
        res.json({ liked: false });
        return;
      }

      await db.insert(likes).values({ userId: me.id, postId });
      await createNotification({
        recipientId: targetPost.userId,
        actorId: me.id,
        type: 'like',
        entityId: postId,
        message: `${me.fullName} liked your post${targetPost.title ? `: "${targetPost.title}"` : '.'}`,
      });
      res.json({ liked: true });
    } catch (error) {
      console.error('POST /api/posts/:id/like error:', error);
      res.status(500).json({ error: 'Failed to update like.' });
    }
  });

  app.post('/api/posts/:id/bookmark', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId)) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });

      const existing = await db
        .select()
        .from(bookmarks)
        .where(and(eq(bookmarks.userId, me.id), eq(bookmarks.postId, postId)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
        res.json({ bookmarked: false });
        return;
      }
      await db.insert(bookmarks).values({ userId: me.id, postId });
      res.json({ bookmarked: true });
    } catch (error) {
      console.error('POST /api/posts/:id/bookmark error:', error);
      res.status(500).json({ error: 'Failed to update bookmark.' });
    }
  });

  app.get('/api/posts/:id/comments', async (req, res) => {
    try {
      const postId = Number(req.params.id);
      if (!Number.isInteger(postId)) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const rows = await db
        .select({
          comment: comments,
          author: {
            id: users.id,
            username: users.username,
            fullName: users.fullName,
            avatarUrl: users.avatarUrl,
            isVerified: users.isVerified,
          },
        })
        .from(comments)
        .innerJoin(users, eq(comments.userId, users.id))
        .where(eq(comments.postId, postId))
        .orderBy(asc(comments.createdAt));

      res.json({
        comments: rows.map((r) => ({
          id: r.comment.id,
          postId: r.comment.postId,
          userId: r.comment.userId,
          content: r.comment.content,
          createdAt: r.comment.createdAt.toISOString(),
          author: r.author,
        })),
      });
    } catch (error) {
      console.error('GET /api/posts/:id/comments error:', error);
      res.status(500).json({ error: 'Failed to load comments.' });
    }
  });

  app.post('/api/posts/:id/comments', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
      if (!Number.isInteger(postId) || content.length < 1 || content.length > 1500) {
        res.status(400).json({ error: 'Please enter a valid comment.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const [targetPost] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
      if (!targetPost) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }

      const [created] = await db
        .insert(comments)
        .values({ postId, userId: me.id, content })
        .returning();

      await createNotification({
        recipientId: targetPost.userId,
        actorId: me.id,
        type: 'comment',
        entityId: postId,
        message: `${me.fullName} commented on your post.`,
      });

      res.status(201).json({
        comment: {
          id: created.id,
          postId: created.postId,
          userId: created.userId,
          content: created.content,
          createdAt: created.createdAt.toISOString(),
          author: {
            id: me.id,
            username: me.username,
            fullName: me.fullName,
            avatarUrl: me.avatarUrl,
            isVerified: me.isVerified,
          },
        },
      });
    } catch (error) {
      console.error('POST /api/posts/:id/comments error:', error);
      res.status(500).json({ error: 'Failed to post comment.' });
    }
  });

  app.post('/api/posts/:id/report', requireAuth, async (req: AuthRequest, res) => {
    try {
      const postId = Number(req.params.id);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      const details = typeof req.body?.details === 'string' ? req.body.details.trim() : '';
      if (!Number.isInteger(postId) || !reason) {
        res.status(400).json({ error: 'Please select a report reason.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });

      await db.insert(reports).values({
        reporterId: me.id,
        postId,
        reason: reason.slice(0, 120),
        details: details.slice(0, 1000),
        status: 'open',
      });
      res.status(201).json({ reported: true });
    } catch (error) {
      console.error('POST /api/posts/:id/report error:', error);
      res.status(500).json({ error: 'Failed to submit report.' });
    }
  });

  // ---------- STORIES ----------
  app.get('/api/stories', async (_req, res) => {
    try {
      const active = await getActiveStories();
      res.json({ stories: active });
    } catch (error) {
      console.error('GET /api/stories error:', error);
      res.status(500).json({ error: 'Failed to load stories.' });
    }
  });

  const createStorySchema = z.object({
    caption: z.string().trim().min(2).max(400),
    codeSnippet: z.string().max(800).optional().default(''),
    accentTheme: z.enum(['cobalt', 'slate', 'emerald', 'amber']).default('cobalt'),
  });

  app.post('/api/stories', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = createStorySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid story' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const [created] = await db
        .insert(stories)
        .values({
          userId: me.id,
          caption: parsed.data.caption,
          codeSnippet: parsed.data.codeSnippet,
          accentTheme: parsed.data.accentTheme,
          expiresAt,
        })
        .returning();

      res.status(201).json({
        story: {
          id: created.id,
          userId: created.userId,
          caption: created.caption,
          codeSnippet: created.codeSnippet,
          mediaUrl: created.mediaUrl,
          accentTheme: created.accentTheme,
          expiresAt: created.expiresAt.toISOString(),
          createdAt: created.createdAt.toISOString(),
          author: {
            id: me.id,
            username: me.username,
            fullName: me.fullName,
            headline: me.headline,
            avatarUrl: me.avatarUrl,
            isVerified: me.isVerified,
          },
        },
      });
    } catch (error) {
      console.error('POST /api/stories error:', error);
      res.status(500).json({ error: 'Failed to publish story.' });
    }
  });

  // ---------- COMMUNITIES ----------
  app.get('/api/communities', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const viewerId = await resolveViewerId(req);
      const list = await getCommunitiesList(viewerId);
      res.json({ communities: list });
    } catch (error) {
      console.error('GET /api/communities error:', error);
      res.status(500).json({ error: 'Failed to load communities.' });
    }
  });

  const createCommunitySchema = z.object({
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(800),
    category: z.string().trim().min(2).max(60),
  });

  app.post('/api/communities', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = createCommunitySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid community data' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const slugBase = parsed.data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
      const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

      const [created] = await db
        .insert(communities)
        .values({
          name: parsed.data.name,
          slug,
          description: parsed.data.description,
          category: parsed.data.category,
          coverUrl: '/src/assets/images/cover_developer_studio_1797096943097.jpg',
          createdBy: me.id,
        })
        .returning();

      await db
        .insert(communityMembers)
        .values({ communityId: created.id, userId: me.id, role: 'admin' })
        .onConflictDoNothing();

      res.status(201).json({
        community: {
          ...created,
          memberCount: 1,
          postCount: 0,
          isMember: true,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('POST /api/communities error:', error);
      res.status(500).json({ error: 'Failed to create community.' });
    }
  });

  app.post('/api/communities/:id/join', requireAuth, async (req: AuthRequest, res) => {
    try {
      const communityId = Number(req.params.id);
      if (!Number.isInteger(communityId)) {
        res.status(400).json({ error: 'Invalid community ID.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });

      const existing = await db
        .select()
        .from(communityMembers)
        .where(and(eq(communityMembers.communityId, communityId), eq(communityMembers.userId, me.id)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(communityMembers).where(eq(communityMembers.id, existing[0].id));
        res.json({ joined: false });
        return;
      }
      await db.insert(communityMembers).values({ communityId, userId: me.id, role: 'member' });
      res.json({ joined: true });
    } catch (error) {
      console.error('POST /api/communities/:id/join error:', error);
      res.status(500).json({ error: 'Failed to update membership.' });
    }
  });

  // ---------- JOBS ----------
  app.get('/api/jobs', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const viewerId = await resolveViewerId(req);
      const type = typeof req.query.type === 'string' ? req.query.type : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const list = await getJobsList(viewerId, type, q);
      res.json({ jobs: list });
    } catch (error) {
      console.error('GET /api/jobs error:', error);
      res.status(500).json({ error: 'Failed to load jobs.' });
    }
  });

  const createJobSchema = z.object({
    companyName: z.string().trim().min(2).max(140),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(3000),
    skillsRequired: z.string().trim().min(2).max(300),
    location: z.string().trim().min(2).max(120),
    employmentType: z.enum(['Full-time', 'Contract', 'Freelance', 'Remote']).default('Full-time'),
    salaryRange: z.string().trim().max(80).optional().default(''),
  });

  app.post('/api/jobs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = createJobSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid job listing' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const d = parsed.data;
      const [created] = await db
        .insert(jobs)
        .values({
          postedBy: me.id,
          companyName: d.companyName,
          title: d.title,
          description: d.description,
          skillsRequired: d.skillsRequired,
          location: d.location,
          employmentType: d.employmentType,
          salaryRange: d.salaryRange,
        })
        .returning();

      res.status(201).json({
        job: {
          ...created,
          posterName: me.fullName,
          posterUsername: me.username,
          skillsRequired: created.skillsRequired.split(',').map((s) => s.trim()).filter(Boolean),
          applicationCount: 0,
          hasApplied: false,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('POST /api/jobs error:', error);
      res.status(500).json({ error: 'Failed to publish job.' });
    }
  });

  const applyJobSchema = z.object({
    coverNote: z.string().trim().min(5, 'Please include a short cover note.').max(2000),
    portfolioUrl: safeHttpUrlSchema.optional().default(''),
  });

  app.post('/api/jobs/:id/apply', requireAuth, async (req: AuthRequest, res) => {
    try {
      const jobId = Number(req.params.id);
      const parsed = applyJobSchema.safeParse(req.body);
      if (!Number.isInteger(jobId) || !parsed.success) {
        res.status(400).json({ error: parsed.success ? 'Invalid job ID.' : parsed.error.issues[0]?.message });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const [jobRow] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
      if (!jobRow) {
        res.status(404).json({ error: 'Job listing not found.' });
        return;
      }

      await db
        .insert(jobApplications)
        .values({
          jobId,
          userId: me.id,
          coverNote: parsed.data.coverNote,
          portfolioUrl: parsed.data.portfolioUrl,
        })
        .onConflictDoNothing();

      await createNotification({
        recipientId: jobRow.postedBy,
        actorId: me.id,
        type: 'job_apply',
        entityId: jobId,
        message: `${me.fullName} applied for ${jobRow.title} at ${jobRow.companyName}.`,
      });

      res.status(201).json({ applied: true });
    } catch (error) {
      console.error('POST /api/jobs/:id/apply error:', error);
      res.status(500).json({ error: 'Failed to submit application.' });
    }
  });

  // ---------- DIRECT MESSAGES ----------
  app.get('/api/messages/threads', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      const threads = await getMessageThreadsForUser(me.id);
      res.json({ threads });
    } catch (error) {
      console.error('GET /api/messages/threads error:', error);
      res.status(500).json({ error: 'Failed to load conversations.' });
    }
  });

  app.get('/api/messages/:partnerId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const partnerId = Number(req.params.partnerId);
      if (!Number.isInteger(partnerId)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });

      await db
        .update(messages)
        .set({ isRead: true })
        .where(and(eq(messages.senderId, partnerId), eq(messages.recipientId, me.id), eq(messages.isRead, false)));

      const rows = await db
        .select()
        .from(messages)
        .where(
          or(
            and(eq(messages.senderId, me.id), eq(messages.recipientId, partnerId)),
            and(eq(messages.senderId, partnerId), eq(messages.recipientId, me.id)),
          ),
        )
        .orderBy(asc(messages.createdAt))
        .limit(100);

      res.json({
        messages: rows.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          recipientId: m.recipientId,
          content: m.content,
          isRead: m.isRead,
          createdAt: m.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('GET /api/messages/:partnerId error:', error);
      res.status(500).json({ error: 'Failed to load messages.' });
    }
  });

  app.post('/api/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const recipientId = Number(req.body?.recipientId);
      const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
      if (!Number.isInteger(recipientId) || !content || content.length > 2000) {
        res.status(400).json({ error: 'Message content and recipient are required.' });
        return;
      }
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      if (me.id === recipientId) {
        res.status(400).json({ error: 'Cannot message yourself.' });
        return;
      }

      const [created] = await db
        .insert(messages)
        .values({ senderId: me.id, recipientId, content })
        .returning();

      await createNotification({
        recipientId,
        actorId: me.id,
        type: 'message',
        entityId: me.id,
        message: `${me.fullName} sent you a direct message.`,
      });

      res.status(201).json({
        message: {
          id: created.id,
          senderId: created.senderId,
          recipientId: created.recipientId,
          content: created.content,
          isRead: created.isRead,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (error) {
      console.error('POST /api/messages error:', error);
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  // ---------- NOTIFICATIONS ----------
  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });

      const rows = await db
        .select({
          notification: notifications,
          actor: {
            id: users.id,
            username: users.username,
            fullName: users.fullName,
            avatarUrl: users.avatarUrl,
          },
        })
        .from(notifications)
        .leftJoin(users, eq(notifications.actorId, users.id))
        .where(eq(notifications.recipientId, me.id))
        .orderBy(desc(notifications.createdAt))
        .limit(40);

      res.json({
        notifications: rows.map((r) => ({
          id: r.notification.id,
          type: r.notification.type,
          entityId: r.notification.entityId,
          message: r.notification.message,
          isRead: r.notification.isRead,
          createdAt: r.notification.createdAt.toISOString(),
          actor: r.actor?.id ? r.actor : null,
        })),
      });
    } catch (error) {
      console.error('GET /api/notifications error:', error);
      res.status(500).json({ error: 'Failed to load notifications.' });
    }
  });

  app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.recipientId, me.id), eq(notifications.isRead, false)));
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/notifications/read-all error:', error);
      res.status(500).json({ error: 'Failed to mark notifications as read.' });
    }
  });

  // ---------- ADMIN & MODERATION ----------
  app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      if (me.role !== 'admin' && me.role !== 'moderator') {
        res.status(403).json({ error: 'Admin or moderator access required.' });
        return;
      }
      const overview = await getAdminOverviewData();
      res.json(overview);
    } catch (error) {
      console.error('GET /api/admin/overview error:', error);
      res.status(500).json({ error: 'Failed to load admin overview.' });
    }
  });

  app.patch('/api/admin/users/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      if (me.role !== 'admin') {
        res.status(403).json({ error: 'Admin privileges required.' });
        return;
      }
      const targetId = Number(req.params.id);
      if (!Number.isInteger(targetId)) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }

      const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
      if (typeof req.body?.isVerified === 'boolean') patch.isVerified = req.body.isVerified;
      if (req.body?.status === 'active' || req.body?.status === 'suspended') {
        patch.status = req.body.status;
      }
      if (['member', 'recruiter', 'moderator', 'admin'].includes(req.body?.role)) {
        patch.role = req.body.role;
      }

      await db.update(users).set(patch).where(eq(users.id, targetId));
      res.json({ updated: true });
    } catch (error) {
      console.error('PATCH /api/admin/users/:id error:', error);
      res.status(500).json({ error: 'Failed to update user.' });
    }
  });

  app.patch('/api/admin/reports/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await getOrCreateAppUser({
        uid: req.user!.uid,
        email: req.user!.email,
        name: req.user!.name,
        picture: req.user!.picture,
      });
      if (me.role !== 'admin' && me.role !== 'moderator') {
        res.status(403).json({ error: 'Moderator privileges required.' });
        return;
      }
      const reportId = Number(req.params.id);
      const action = req.body?.action;
      if (!Number.isInteger(reportId) || !['dismiss', 'hide_post'].includes(action)) {
        res.status(400).json({ error: 'Invalid moderation action.' });
        return;
      }

      const [rep] = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
      if (!rep) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }

      if (action === 'hide_post') {
        await db.update(posts).set({ status: 'hidden', updatedAt: new Date() }).where(eq(posts.id, rep.postId));
        await db.update(reports).set({ status: 'resolved' }).where(eq(reports.id, reportId));
      } else {
        await db.update(reports).set({ status: 'dismissed' }).where(eq(reports.id, reportId));
      }
      res.json({ updated: true });
    } catch (error) {
      console.error('PATCH /api/admin/reports/:id error:', error);
      res.status(500).json({ error: 'Failed to resolve report.' });
    }
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found.', path: req.url });
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('Unhandled API error:', err);
      res.status(500).json({ error: 'Internal server error.' });
    },
  );

  return app;
}
