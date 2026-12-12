export interface SkillItem {
  id: number;
  name: string;
  category: string;
}

export interface DeveloperProfile {
  id: number;
  uid: string;
  username: string;
  email?: string;
  role: string;
  status: string;
  fullName: string;
  headline: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  location: string;
  websiteUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  experienceYears: number;
  isVerified: boolean;
  plan: string;
  createdAt: string;
  skills: string[];
  followerCount: number;
  followingCount: number;
  postCount: number;
  isFollowing?: boolean;
}

export interface PostItem {
  id: number;
  userId: number;
  communityId: number | null;
  communityName: string | null;
  communitySlug: string | null;
  postType: 'text' | 'code' | 'article' | 'image' | 'question' | string;
  title: string;
  content: string;
  codeSnippet: string;
  codeLanguage: string;
  mediaUrl: string;
  tags: string[];
  status: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
    fullName: string;
    headline: string;
    avatarUrl: string;
    isVerified: boolean;
    role: string;
  };
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
}

export interface CommentItem {
  id: number;
  postId: number;
  userId: number;
  content: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
    fullName: string;
    avatarUrl: string;
    isVerified: boolean;
  };
}

export interface StoryItem {
  id: number;
  userId: number;
  caption: string;
  codeSnippet: string;
  mediaUrl: string;
  accentTheme: string;
  expiresAt: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
    fullName: string;
    headline: string;
    avatarUrl: string;
    isVerified: boolean;
  };
}

export interface CommunityItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  category: string;
  coverUrl: string;
  memberCount: number;
  postCount: number;
  isMember: boolean;
  createdAt: string;
}

export interface JobItem {
  id: number;
  postedBy: number;
  posterName: string;
  posterUsername: string;
  companyName: string;
  title: string;
  description: string;
  skillsRequired: string[];
  location: string;
  employmentType: string;
  salaryRange: string;
  status: string;
  applicationCount: number;
  hasApplied: boolean;
  createdAt: string;
}

export interface MessageThread {
  partner: {
    id: number;
    username: string;
    fullName: string;
    headline: string;
    avatarUrl: string;
    isVerified: boolean;
  };
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface DirectMessage {
  id: number;
  senderId: number;
  recipientId: number;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  type: string;
  entityId: number | null;
  message: string;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: number;
    username: string;
    fullName: string;
    avatarUrl: string;
  } | null;
}

export interface AdminOverview {
  metrics: {
    totalUsers: number;
    verifiedUsers: number;
    totalPosts: number;
    totalCommunities: number;
    totalJobs: number;
    openReports: number;
  };
  users: DeveloperProfile[];
  reports: {
    id: number;
    reason: string;
    details: string;
    status: string;
    createdAt: string;
    reporterUsername: string;
    postId: number;
    postContent: string;
    postStatus: string;
    postAuthorUsername: string;
  }[];
}
