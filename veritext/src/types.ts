export type ToneType =
  | 'natural_academic'
  | 'casual_conversational'
  | 'creative_storytelling'
  | 'professional_business'
  | 'simple_direct';

export type HumanizeIntensity = 'subtle' | 'balanced' | 'maximum';

export type ReadabilityLevel = 'high_school' | 'college' | 'general';

export interface FlaggedWord {
  word: string;
  category: 'overused_phrase' | 'academic_jargon' | 'robotic_transition' | 'predictable_pattern' | 'formal_cliche';
  reason: string;
  confidence: 'high' | 'medium' | 'low';
  alternatives: string[];
}

export interface FlaggedSentence {
  sentence: string;
  aiScore: number; // 0 to 100
  reason: string;
}

export interface DetectionResult {
  overallAiScore: number; // 0 - 100
  overallHumanScore: number; // 0 - 100
  confidence: 'High' | 'Medium' | 'Low';
  readability: string;
  perplexity: number;
  burstiness: number;
  formality: number;
  aiTriggersCount: number;
  flaggedSentences: FlaggedSentence[];
  flaggedWords: FlaggedWord[];
  summary: string;
  analyzedAt: string;
}

export interface TextChange {
  original: string;
  replacedWith: string;
  reason: string;
}

export interface HumanizeResult {
  originalText: string;
  humanizedText: string;
  changesMade: TextChange[];
  estimatedBypassScore: number; // estimated remaining AI-likelihood, e.g. 5 means ~95% human
  keyImprovements: string[];
  tone: ToneType;
  intensity: HumanizeIntensity;
  humanizedAt: string;
}
