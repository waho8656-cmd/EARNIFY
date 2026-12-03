export type Language = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';

export type NavRoute =
  | 'home'
  | 'monetization'
  | 'explore'
  | 'feed'
  | 'packages'
  | 'tasks'
  | 'task-details'
  | 'creator'
  | 'communities'
  | 'messages'
  | 'notifications'
  | 'business'
  | 'wallet'
  | 'referrals'
  | 'profile'
  | 'store'
  | 'settings'
  | 'support'
  | 'admin';

export type UserRole = 'user' | 'creator' | 'business' | 'moderator' | 'admin';
export type AccountStatus = 'active' | 'deactivated' | 'suspended' | 'deletion_requested';

export interface UserDocument {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  photoURL: string;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  isVerifiedBadge: boolean;
  isAdult18Plus: boolean;
  dateOfBirth: string;
  country: string;
  language: Language;
  level: string;
  referralCode: string;
  referredBy?: string;
  createdAt: any;
  updatedAt: any;
}

export interface UserProfilePublic {
  uid: string;
  fullName: string;
  username: string;
  photoURL: string;
  bio: string;
  skills: string[];
  district: string;
  role: UserRole;
  isVerifiedBadge: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  completedTasksCount: number;
  level: string;
  updatedAt: any;
}

export type PostType = 'text' | 'image' | 'multi_image' | 'video' | 'link';
export type PostPrivacy = 'public' | 'followers' | 'community';
export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'support';

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorPhotoURL: string;
  authorVerified?: boolean;
  type: PostType;
  content: string;
  mediaUrls: string[];
  linkUrl?: string;
  linkTitle?: string;
  hashtags: string[];
  privacy: PostPrivacy;
  communityId?: string;
  communityName?: string;
  reactionCounts: Record<ReactionType, number>;
  totalReactions: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  isHidden?: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorPhotoURL: string;
  content: string;
  parentCommentId?: string | null;
  createdAt: any;
  updatedAt: any;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorPhotoURL: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  caption: string;
  privacy: 'public' | 'followers';
  reactionCount: number;
  expiresAt: any;
  createdAt: any;
}

export type TaskCategory =
  | 'Graphic Design'
  | 'Video Editing'
  | 'Writing'
  | 'Translation'
  | 'Data Entry'
  | 'Product Listing'
  | 'Website Testing'
  | 'Digital Marketing'
  | 'Content Preparation'
  | 'Other Approved Digital Services';

export type TaskWorkflowStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Published'
  | 'Applied'
  | 'Assigned'
  | 'In Progress'
  | 'Submitted'
  | 'Under Review'
  | 'Revision Required'
  | 'Approved'
  | 'Rejected'
  | 'Paid'
  | 'Cancelled';

export interface TaskItem {
  id: string;
  campaignId: string;
  businessId: string;
  businessName: string;
  businessVerified: boolean;
  title: string;
  description: string;
  category: TaskCategory;
  requiredSkills: string[];
  totalBudgetMinor: number;
  paymentPerTaskMinor: number;
  platformFeeMinor: number;
  deadline: string;
  totalSlots: number;
  availableSlots: number;
  submissionRequirements: string;
  rules: string;
  status: TaskWorkflowStatus;
  fundingVerified: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface TaskApplication {
  id: string;
  taskId: string;
  taskTitle: string;
  applicantId: string;
  applicantName: string;
  applicantUsername: string;
  businessId: string;
  coverNote: string;
  portfolioUrl?: string;
  status: 'Applied' | 'Assigned' | 'Rejected';
  createdAt: any;
}

export interface TaskSubmission {
  id: string;
  taskId: string;
  taskTitle: string;
  assignmentId: string;
  workerId: string;
  workerName: string;
  businessId: string;
  paymentMinor: number;
  evidenceText: string;
  evidenceUrl?: string;
  status: 'Submitted' | 'Under Review' | 'Revision Required' | 'Approved' | 'Rejected' | 'Paid';
  rejectionReason?: string;
  idempotencyKey: string;
  createdAt: any;
  reviewedAt?: any;
}

export interface TaskDispute {
  id: string;
  taskId: string;
  submissionId: string;
  workerId: string;
  workerName: string;
  businessId: string;
  reason: string;
  details: string;
  status: 'Open' | 'Under Investigation' | 'Resolved Worker' | 'Resolved Business';
  resolutionNote?: string;
  createdAt: any;
}

export interface BusinessRecord {
  id: string;
  ownerId: string;
  businessName: string;
  industry: string;
  tradeLicenseOrRegistration?: string;
  website?: string;
  district: string;
  description: string;
  escrowBalanceMinor?: number;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected';
  subscriptionPlan: 'Standard' | 'Growth' | 'Enterprise';
  createdAt: any;
  updatedAt: any;
}

export interface CreatorProfile {
  uid: string;
  displayName: string;
  niche: string;
  monetizationStatus: 'Not Applied' | 'Pending Review' | 'Approved' | 'Rejected';
  originalPostsCount: number;
  followersCount: number;
  eligibleRevenueMinor: number;
  policyCompliant: boolean;
  updatedAt: any;
}

export interface WalletAccount {
  uid: string;
  currency: 'BDT';
  availableBalanceMinor: number;
  pendingBalanceMinor: number;
  totalEarnedMinor: number;
  totalWithdrawnMinor: number;
  taskEarningsMinor: number;
  creatorEarningsMinor: number;
  campaignEarningsMinor: number;
  referralEarningsMinor: number;
  updatedAt: any;
}

export type LedgerTransactionType =
  | 'Task Payment'
  | 'Creator Payment'
  | 'Creator Monetization'
  | 'Package Purchase'
  | 'Store Purchase'
  | 'Campaign Payment'
  | 'Approved Referral Reward'
  | 'Withdrawal'
  | 'Refund'
  | 'Reversal';

export interface FinancialLedgerEntry {
  transactionId: string;
  uid: string;
  amountMinor: number;
  currency: 'BDT';
  type: LedgerTransactionType;
  referenceId: string;
  description: string;
  status: 'Pending' | 'Verified' | 'Paid' | 'Reversed' | 'Failed';
  idempotencyKey: string;
  createdAt: any;
  verifiedAt?: any;
}

export type WithdrawalMethod = 'bKash' | 'Nagad' | 'Bank Transfer';
export type WithdrawalStatus =
  | 'Requested'
  | 'Under Review'
  | 'Approved'
  | 'Processing'
  | 'Paid'
  | 'Rejected'
  | 'Failed';

export interface WithdrawalRequest {
  id: string;
  uid: string;
  userName: string;
  method: WithdrawalMethod;
  accountLabel: string;
  amountMinor: number;
  feeMinor: number;
  netAmountMinor: number;
  currency: 'BDT';
  status: WithdrawalStatus;
  idempotencyKey: string;
  reviewNote?: string;
  providerReference?: string;
  createdAt: any;
  updatedAt: any;
}

export interface CommunityItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  privacy: 'public' | 'private';
  coverUrl?: string;
  rules: string[];
  creatorId: string;
  membersCount: number;
  createdAt: any;
}

export interface ConversationItem {
  id: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  participantPhotos: Record<string, string>;
  lastMessage: string;
  lastMessageAt: any;
  unreadCounts: Record<string, number>;
  blockedBy?: string[];
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  imageUrl?: string;
  readBy: string[];
  createdAt: any;
}

export interface NotificationItem {
  id: string;
  uid: string;
  type:
    | 'New Follower'
    | 'Post Reaction'
    | 'New Comment'
    | 'New Message'
    | 'Task Assignment'
    | 'Task Approval'
    | 'Task Rejection'
    | 'Payment Update'
    | 'Creator Application Update'
    | 'Campaign Update'
    | 'System Announcement';
  title: string;
  body: string;
  isRead: boolean;
  linkRoute?: NavRoute;
  createdAt: any;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  targetType: 'post' | 'comment' | 'story' | 'conversation' | 'community' | 'user';
  targetId: string;
  reason: string;
  status: 'Open' | 'Reviewed' | 'Action Taken' | 'Dismissed';
  createdAt: any;
}

export interface SupportTicket {
  id: string;
  uid: string;
  userEmail: string;
  subject: string;
  category: 'Task & Dispute' | 'Wallet & Payout' | 'Account & Safety' | 'Business Billing' | 'Bug Report';
  message: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: any;
}

export interface PlatformSettingsDoc {
  brandName: string;
  tagline: string;
  taskServiceFeePercent: number;
  creatorCampaignFeePercent: number;
  minWithdrawalMinor: number;
  bKashFeePercent: number;
  nagadFeePercent: number;
  bankTransferFlatMinor: number;
  creatorEligibilityMinPosts: number;
  creatorEligibilityMinFollowers: number;
  maintenanceMode: boolean;
  updatedAt?: any;
}

export interface MonetizationPackageTier {
  id: 'mono_50' | 'mono_100' | 'mono_200';
  nameEn: string;
  nameBn: string;
  priceMinor: number;
  maxReturnMinor: number;
  profitMinor: number;
  rewardPerPostMinor: number;
  totalPostsTarget: number;
}

export interface MonetizationSubscription {
  id: string;
  uid: string;
  packageId: 'mono_50' | 'mono_100' | 'mono_200';
  packageName: string;
  priceMinor: number;
  maxReturnMinor: number;
  profitMinor: number;
  rewardPerPostMinor: number;
  totalPostsTarget: number;
  earnedMinor: number;
  postsCount: number;
  status: 'Active' | 'Completed';
  createdAt: any;
  updatedAt: any;
}

export interface MonetizationOrder {
  id: string;
  uid: string;
  userName: string;
  username: string;
  packageId: 'mono_50' | 'mono_100' | 'mono_200';
  packageName: string;
  amountMinor: number;
  maxReturnMinor: number;
  paymentMethod: string;
  senderNumber?: string;
  reference: string;
  status: 'Completed' | 'Pending Verification' | 'Rejected';
  createdAt: any;
  updatedAt: any;
}

