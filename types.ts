
export enum UserRole {
  RESEARCHER = 'RESEARCHER',
  ADMIN = 'ADMIN',
}

export enum ProjectType {
  SYSTEMATIC_REVIEW = 'Systematic Review',
  SCOPING_REVIEW = 'Scoping Review',
  META_ANALYSIS = 'Meta-Analysis',
}

export enum ArticleStatus {
  UNSCREENED = 'unscreened',
  INCLUDED = 'included',
  EXCLUDED = 'excluded',
  MAYBE = 'maybe',
}

export enum ExclusionReason {
  OUT_OF_SCOPE = 'Out of Scope',
  WRONG_POPULATION = 'Wrong Population',
  WRONG_INTERVENTION = 'Wrong Intervention',
  WRONG_STUDY_DESIGN = 'Wrong Study Design',
  NOT_PEER_REVIEWED = 'Not Peer Reviewed',
  NO_FULL_TEXT = 'Full Text Not Available',
  DUPLICATE = 'Duplicate',
  OTHER = 'Other'
}

export interface ScreeningCriteria {
  keywords: string;
  startYear: number;
  endYear: number;
  population: string;
  intervention: string;
  studyDesign: string;
  language: string;
  // New fields for specific points
  inclusionPoints: string[];
  exclusionPoints: string[];
}

// --- Qualitative Coding Types ---

export interface AutoCoding {
  primaryQuote: string;
  openCodes: string[];
  axialCodes: { name: string; openCodes: string[] }[];
  selectiveTheme: string;
}

export interface Article {
  id: string;
  title: string;
  authors: string[];
  year: number;
  journal: string;
  abstract: string;
  keywords: string[];
  method?: string; 
  
  // Screening 1 (Title/Abstract)
  status: ArticleStatus;
  aiSuggestion?: 'included' | 'excluded' | 'maybe'; 
  aiReasoning?: string;
  aiConfidence?: number; 
  exclusionReason?: ExclusionReason | string;
  
  // Qualitative Coding & Screening 2
  autoCoding?: AutoCoding; // AI Generated Qualitative Data
  screening2Included?: boolean; // Final inclusion checkbox (Screening 2)
  
  country?: string;
  doi?: string;
}

export interface Code {
  id: string;
  name: string;
  color: string;
  type: 'open' | 'axial' | 'theme';
  parentId?: string; 
}

// --- Import Pipeline Types ---

export interface CsvHeaderInfo {
  headers: string[];
  totalRows: number;
  sampleRows: string[][];
}

export interface ColumnConfig {
  header: string;
  sample: string;
  selected: boolean;
}

export interface SuggestedTheme {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  use: boolean;
}

// --- AI Configuration Type ---

export interface AiConfig {
  apiKey: string;
  validated: boolean;
  provider: 'gemini';
}

export type CodingDimensionType = 'context' | 'method' | 'outcome' | 'implication' | 'other';

export interface CodingDimension {
  id: CodingDimensionType;
  label: string;
  description: string;
  color: string; 
  enabled: boolean;
}

export interface Quote {
  id: string;
  articleId: string;
  text: string;
  dimension: CodingDimensionType;
  codes: string[]; 
  notes?: string;
}

export interface CodingSchema {
  dimensions: CodingDimension[];
  extractionMode: 'conservative' | 'balanced' | 'exploratory';
}

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  description: string;
  createdAt: string;
  articles: Article[];
  codes: Code[];
  quotes?: Quote[];
  codingSchema?: CodingSchema;
  criteria?: ScreeningCriteria;
  
  // New workflow state
  csvHeaderInfo?: CsvHeaderInfo;
  columnSelection?: ColumnConfig[]; 
  themes?: SuggestedTheme[];
  
  screeningCompleted?: boolean; // Record screening finished
  themesGenerated?: boolean;    // Themes have been generated and confirmed
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  plan: 'free' | 'pro' | 'institution';
  organization?: string;
  roleDetail?: string; 
  avatarUrl?: string;
}

export interface PrismaStats {
  identified: number;
  duplicatesRemoved: number;
  screened: number;
  excludedScreening1: number;
  eligibleForCoding: number;
  excludedScreening2: number;
  included: number;
}

export interface ImportStats {
  totalRows: number;
  valid: number;
  invalid: number;
  duplicates: number;
}
