export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  education: string;
  experienceYears: number;
  experienceSummary: string;
  skills: string[];
  redrobSignals: {
    assessmentScore: number; // 0-100
    cognitiveAbility: number; // 0-100
    behavioralFit: number;    // 0-100
    technicalVerify: boolean;
  };
  matchResult?: MatchResult;
}

export interface MatchResult {
  candidateId: string;
  overallMatchScore: number; // 0-100
  semanticSimilarityScore: number; // 0-100
  skillMatchScore: number; // 0-100
  experienceMatchScore: number; // 0-100
  educationMatchScore: number; // 0-100
  locationMatchScore: number; // 0-100
  redrobSignalScore: number; // 0-100
  recommendation: 'Highly Recommended' | 'Recommended' | 'Consider' | 'Not Recommended';
  reasoning: string;
  matchedSkills: string[];
  missingSkills: string[];
  lastProcessed: string;
}

export interface JobDescription {
  title: string;
  company: string;
  location: string;
  summary: string;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  educationRequired: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  level: 'INFO' | 'DEBUG' | 'WARN' | 'ERROR';
  message: string;
  method?: string;
  url?: string;
  durationMs?: number;
  stack?: string;
  details?: string;
  statusCode?: number;
  ip?: string;
  userAgent?: string;
}

export interface PipelineProgress {
  status: 'idle' | 'processing' | 'completed' | 'failed';
  currentCandidateIndex: number;
  totalCandidates: number;
  currentStep: string;
  progressPercent: number;
  logs: string[];
  stage?: 'idle' | 'parsing' | 'embedding' | 'matching' | 'validating' | 'completed' | 'failed';
  validationStatus?: {
    status: 'pending' | 'success' | 'failed';
    message: string;
    fileValidated?: string;
    validatedAt?: string;
    errors?: string[];
  };
}
