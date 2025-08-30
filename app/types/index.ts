import { z } from 'zod';

// Claim extraction schemas
export const ClaimSchema = z.object({
  claim: z.string().min(1, "Claim cannot be empty"),
  original_text: z.string().min(1, "Original text cannot be empty")
});

export const ExtractClaimsRequestSchema = z.object({
  content: z.string().min(50, "Content must be at least 50 characters long")
});

export const ExtractClaimsResponseSchema = z.object({
  claims: z.array(ClaimSchema)
});

// Web search schemas
export const WebSearchResultSchema = z.object({
  text: z.string(),
  url: z.string().url()
});

export const GroundingSearchRequestSchema = z.object({
  query: z.string().min(1, "Search query cannot be empty")
});

export const GroundingSearchResponseSchema = z.object({
  results: z.array(WebSearchResultSchema)
});

// Fact verification schemas
export const VerificationAssessmentSchema = z.enum(["True", "False", "Insufficient Information"]);

export const VerificationResultSchema = z.object({
  claim: z.string(),
  assessment: VerificationAssessmentSchema,
  summary: z.string(),
  fixed_original_text: z.string(),
  confidence_score: z.number().min(0).max(100),
  web_sources: z.array(WebSearchResultSchema)
});

export const VerifyClaimsRequestSchema = z.object({
  claim: z.string(),
  original_text: z.string(),
  web_sources: z.array(WebSearchResultSchema)
});

export const VerifyClaimsResponseSchema = z.object({
  result: VerificationResultSchema
});

// UI state types
export interface FactCheckerState {
  content: string;
  isLoading: boolean;
  claims: Claim[];
  verificationResults: VerificationResult[];
  error: string | null;
  currentStep: 'input' | 'extracting' | 'searching' | 'verifying' | 'complete';
}

export interface Claim {
  claim: string;
  original_text: string;
}

export interface WebSearchResult {
  text: string;
  url: string;
}

export interface VerificationResult {
  claim: string;
  assessment: "True" | "False" | "Insufficient Information";
  summary: string;
  fixed_original_text: string;
  confidence_score: number;
  web_sources: WebSearchResult[];
}

// API error types
export interface APIError {
  error: string;
  details?: string;
}

// Component props types
export interface FactCheckerProps {
  className?: string;
}

export interface PreviewBoxProps {
  originalText: string;
  verificationResults: VerificationResult[];
  onClaimSelect: (claim: string) => void;
  selectedClaim: string | null;
}

export interface ClaimsListResultProps {
  claims: Claim[];
  verificationResults: VerificationResult[];
  onClaimSelect: (claim: string) => void;
  selectedClaim: string | null;
}

export interface LoadingMessagesProps {
  currentStep: 'input' | 'extracting' | 'searching' | 'verifying' | 'complete';
}

// Image verification types
export interface ImageVerificationResult {
  analysis: string;
  isAuthentic: boolean;
  confidence: number;
  artworkName: string;
  modifications: string;
  comparisonImageUrl: string;
}

export interface ImageVerificationResponse {
  success: boolean;
  analysis: ImageVerificationResult;
  searchResults: BraveSearchResult[];
  searchQuery: string;
  annotatedImageUrl?: string;
}

export interface BraveSearchResult {
  title: string;
  url: string;
  image: string; // This is now the direct image URL (properties.url or thumbnail.src)
  source: string;
}
