-- MiningWebs PostgreSQL Schema for Supabase
-- Run this in Supabase Dashboard -> SQL Editor (idempotent)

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

-- Unique & performance indexes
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
