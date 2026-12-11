export type Industry =
  | "culture"
  | "trade"
  | "construction"
  | "education"
  | "international"
  | "it"
  | "journalism"
  | "tourism"
  | "banking";

export type ProjectStage =
  | "idea"
  | "preSeed"
  | "seed"
  | "seriesA"
  | "seriesB";

export type ProjectStatus = "draft" | "review" | "active" | "closed" | "changes" | "rejected";

export type DealStatus = "pending" | "escrow" | "completed" | "rejected";

export type KycStatus = "none" | "pending" | "verified";

export type Role = "investor" | "founder" | "admin";

export type Locale = "ru" | "en" | "kk" | "zh";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  country: string;
  kyc: KycStatus;
  banned?: boolean;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  industry: Industry;
  country: string;
  stage: ProjectStage;
  status: ProjectStatus;
  shortDesc: Record<Locale, string>;
  longDesc: Record<Locale, string>;
  pitchDeckUrl: string;
  founderId: string;
  founderName: string;
  targetAmount: number;
  raisedAmount: number;
  investorsCount: number;
  minTicket: number;
  equityOffered: number;
  roundCloseDate: string;
  cover: string;
  team: { name: string; role: string; avatar: string }[];
  milestones: { date: string; title: Record<Locale, string>; done: boolean }[];
  docs: { name: string; size: string }[];
  submittedAt: string;
  moderationComment?: string;
}

export interface Deal {
  id: string;
  projectId: string;
  projectName: string;
  investorId: string;
  amount: number;
  status: DealStatus;
  date: string;
  currency: string;
  projectSnapshot?: Project;
}

export interface Transaction {
  id: string;
  projectId: string;
  projectName: string;
  userId: string;
  userName: string;
  type: "investment" | "refund" | "payout";
  amount: number;
  currency: string;
  escrow: boolean;
  date: string;
}

export interface ChatMessage {
  id: string;
  from: "me" | "them";
  text: string;
  time: string;
}

export interface ChatThread {
  id: string;
  counterpartName: string;
  counterpartAvatar: string;
  counterpartRole: string;
  lastMessage: string;
  lastTime: string;
  unread: number;
  messages: ChatMessage[];
}

export interface ModerationItem extends Project {}

export interface IndustryMeta {
  id: Industry;
  color: string;
  icon: string;
}
