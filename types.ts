
export interface AnalysisSummary {
  objective: string;
  keyDiscussionPoints: string[];
  customerPainPoints: string[];
  pxResponses: string[];
  finalOutcome: string;
  nextSteps: string[];
}

export interface AnalysisInsights {
  sentiment: 'positive' | 'neutral' | 'negative';
  risks: string[];
  themes: string[];
  opportunities: string[];
}

export interface AnalysisResult {
  fileName: string;
  detectedLanguages: string[];
  originalTranscript: string;
  englishTranslation: string;
  summary: AnalysisSummary;
  insights: AnalysisInsights;
}

export interface FileProcessingState {
  id: string; // Unique identifier for each upload instance
  file: File;
  status: 'idle' | 'queued' | 'processing' | 'completed' | 'error';
  progress: number;
  result?: AnalysisResult;
  error?: string;
}
