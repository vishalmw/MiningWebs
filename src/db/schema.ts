import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    username: varchar('username', { length: 50 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull(),
    role: varchar('role', { length: 30 }).notNull().default('member'),
    status: varchar('status', { length: 30 }).notNull().default('active'),
    fullName: varchar('full_name', { length: 150 }).notNull(),
    headline: varchar('headline', { length: 250 }).notNull().default('Software Developer'),
    bio: text('bio').notNull().default(''),
    avatarUrl: text('avatar_url').notNull().default(''),
    coverUrl: text('cover_url').notNull().default(''),
    location: varchar('location', { length: 150 }).notNull().default(''),
    websiteUrl: text('website_url').notNull().default(''),
    githubUrl: text('github_url').notNull().default(''),
    linkedinUrl: text('linkedin_url').notNull().default(''),
    experienceYears: integer('experience_years').notNull().default(0),
    isVerified: boolean('is_verified').notNull().default(false),
    plan: varchar('plan', { length: 30 }).notNull().default('free'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_users_username').on(table.username)],
);

export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 80 }).notNull().unique(),
  category: varchar('category', { length: 60 }).notNull().default('General'),
});

export const userSkills = pgTable(
  'user_skills',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: integer('skill_id')
      .references(() => skills.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [uniqueIndex('uq_user_skills').on(table.userId, table.skillId)],
);

export const follows = pgTable(
  'follows',
  {
    id: serial('id').primaryKey(),
    followerId: integer('follower_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    followingId: integer('following_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_follows').on(table.followerId, table.followingId)],
);

export const communities = pgTable('communities', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  slug: varchar('slug', { length: 120 }).notNull().unique(),
  description: text('description').notNull(),
  category: varchar('category', { length: 60 }).notNull(),
  coverUrl: text('cover_url').notNull().default(''),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityMembers = pgTable(
  'community_members',
  {
    id: serial('id').primaryKey(),
    communityId: integer('community_id')
      .references(() => communities.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: varchar('role', { length: 30 }).notNull().default('member'),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_community_members').on(table.communityId, table.userId)],
);

export const posts = pgTable(
  'posts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    communityId: integer('community_id').references(() => communities.id, {
      onDelete: 'set null',
    }),
    postType: varchar('post_type', { length: 30 }).notNull().default('text'),
    title: varchar('title', { length: 200 }).notNull().default(''),
    content: text('content').notNull(),
    codeSnippet: text('code_snippet').notNull().default(''),
    codeLanguage: varchar('code_language', { length: 40 }).notNull().default(''),
    mediaUrl: text('media_url').notNull().default(''),
    tags: text('tags').notNull().default(''),
    visibility: varchar('visibility', { length: 30 }).notNull().default('public'),
    status: varchar('status', { length: 30 }).notNull().default('published'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_posts_user_created').on(table.userId, table.createdAt),
    index('idx_posts_status_created').on(table.status, table.createdAt),
  ],
);

export const likes = pgTable(
  'likes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_likes').on(table.userId, table.postId)],
);

export const comments = pgTable(
  'comments',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_comments_post').on(table.postId, table.createdAt)],
);

export const bookmarks = pgTable(
  'bookmarks',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_bookmarks').on(table.userId, table.postId)],
);

export const stories = pgTable(
  'stories',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    caption: text('caption').notNull(),
    codeSnippet: text('code_snippet').notNull().default(''),
    mediaUrl: text('media_url').notNull().default(''),
    accentTheme: varchar('accent_theme', { length: 30 }).notNull().default('slate'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_stories_expiry').on(table.expiresAt)],
);

export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  postedBy: integer('posted_by')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  companyName: varchar('company_name', { length: 140 }).notNull(),
  title: varchar('title', { length: 160 }).notNull(),
  description: text('description').notNull(),
  skillsRequired: text('skills_required').notNull(),
  location: varchar('location', { length: 120 }).notNull(),
  employmentType: varchar('employment_type', { length: 40 }).notNull().default('Full-time'),
  salaryRange: varchar('salary_range', { length: 80 }).notNull().default(''),
  status: varchar('status', { length: 30 }).notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const jobApplications = pgTable(
  'job_applications',
  {
    id: serial('id').primaryKey(),
    jobId: integer('job_id')
      .references(() => jobs.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    coverNote: text('cover_note').notNull(),
    portfolioUrl: text('portfolio_url').notNull().default(''),
    status: varchar('status', { length: 30 }).notNull().default('submitted'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_job_applications').on(table.jobId, table.userId)],
);

export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    senderId: integer('sender_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    recipientId: integer('recipient_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    content: text('content').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_messages_pair').on(table.senderId, table.recipientId, table.createdAt)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    recipientId: integer('recipient_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    actorId: integer('actor_id').references(() => users.id, { onDelete: 'set null' }),
    type: varchar('type', { length: 40 }).notNull(),
    entityId: integer('entity_id'),
    message: text('message').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_notifications_user').on(table.recipientId, table.isRead, table.createdAt)],
);

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  postId: integer('post_id')
    .references(() => posts.id, { onDelete: 'cascade' })
    .notNull(),
  reason: varchar('reason', { length: 120 }).notNull(),
  details: text('details').notNull().default(''),
  status: varchar('status', { length: 30 }).notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  comments: many(comments),
  likes: many(likes),
  bookmarks: many(bookmarks),
  stories: many(stories),
  skills: many(userSkills),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(users, { fields: [posts.userId], references: [users.id] }),
  community: one(communities, { fields: [posts.communityId], references: [communities.id] }),
  comments: many(comments),
  likes: many(likes),
  bookmarks: many(bookmarks),
}));
