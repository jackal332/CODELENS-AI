export type UserRole = 'ADMIN' | 'TEAM_LEAD' | 'DEVELOPER';

export type GateResult = 'PASS' | 'WARN' | 'BLOCK';

export type ReviewStatus =
  | 'QUEUED'
  | 'ANALYZING'
  | 'COMPLETED'
  | 'FAILED'
  | 'PARTIAL';

export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export type FindingCategory =
  | 'SECURITY'
  | 'BUG_RISK'
  | 'PERFORMANCE'
  | 'STYLE'
  | 'MAINTAINABILITY'
  | 'OTHER';

export type FeedbackKind = 'ACCEPT' | 'DISMISS' | 'FALSE_POSITIVE';

export type PrState = 'OPEN' | 'CLOSED' | 'MERGED';

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  email: string;
  role: UserRole;
  displayName: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  teamId: string;
  teamName: string;
  avatarUrl?: string;
  timezone?: string;
  jobTitle?: string;
  theme?: string;
  status?: string;
}

export interface Repository {
  id: string;
  fullName: string;
  htmlUrl: string;
  connected: boolean;
  aiReviewEnabled: boolean;
  staticAnalysisEnabled: boolean;
  passThreshold: number;
  blockThreshold: number;
  confidenceThreshold: number;
  commentSeverityThreshold: string;
  excludedPaths: string[];
  analysisConfig: Record<string, unknown>;
  teamId: string;
  teamName?: string;
  reviewCount?: number;
  webhookStatus?: 'active' | 'failed' | 'pending';
  language?: string;
  lastReviewAt?: string;
  qualityScore?: number;
  gatePassRate?: number;
}

export interface PullRequest {
  id: string;
  repositoryId: string;
  number: number;
  title: string;
  authorLogin: string;
  state: PrState | string;
  headSha: string;
  htmlUrl: string;
  gateResult?: GateResult | null;
  qualityScore?: number | null;
  updatedAt?: string;
}

export interface Finding {
  id: string;
  category: FindingCategory | string;
  severity: FindingSeverity | string;
  filePath: string;
  lineStart: number;
  lineEnd: number;
  message: string;
  suggestedFix: string;
  confidence: number;
  source: string;
  sources: string[];
  status: string;
  excludedFromScore: boolean;
}

export interface Review {
  id: string;
  pullRequestId: string;
  commitSha: string;
  status: ReviewStatus | string;
  qualityScore: number | null;
  gateResult: GateResult | null;
  staticStatus: string;
  aiStatus: string;
  coverageNotes: string;
  partialAi: boolean;
  createdAt: string;
  completedAt: string | null;
  findings: Finding[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  link?: string;
  type?: string;
  severity?: string;
}

export interface AuditEvent {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
  memberCount?: number;
  repositoryCount?: number;
  activeProjects?: number;
  teamLead?: string;
  totalReviews?: number;
  avgQualityScore?: number;
}

export interface DashboardStats {
  reviewsCompleted: number;
  averageScore: number;
  openCriticalFindings: number;
  totalFindings: number;
  totalRepositories?: number;
  prsThisMonth?: number;
  prsLastMonth?: number;
  avgTurnaroundMinutes?: number;
  activeUsers7d?: number;
}

export interface QualityTrendPoint {
  date: string;
  avgScore: number;
}

export interface IssueFrequencyPoint {
  category: string;
  count: number;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface FeatureFlags {
  [key: string]: boolean | string | number;
}
