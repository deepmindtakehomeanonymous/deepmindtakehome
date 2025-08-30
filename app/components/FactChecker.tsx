'use client';

import React, { useState, useRef, useCallback } from 'react';
import { CheckCircle, AlertCircle, XCircle, FileText, Search, Shield } from 'lucide-react';
import { FactCheckerProps, FactCheckerState, Claim, VerificationResult, WebSearchResult } from '../types';
import ClaimsListResult from './ClaimsListResult';
import LoadingMessages from './LoadingMessages';

const SAMPLE_CONTENT = `The Great Wall of China is visible from space with the naked eye. The Great Wall of China is made entirely of stone and brick. It was built slowly over centuries. It was built by multiple dynasties, including the Qin, Han, and Ming dynasties.`;

export default function FactChecker({ className = '' }: FactCheckerProps) {
  const [state, setState] = useState<FactCheckerState>({
    content: '',
    isLoading: false,
    claims: [],
    verificationResults: [],
    error: null,
    currentStep: 'input'
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setState(prev => ({ ...prev, content: value, error: null }));
    
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(Math.max(150, textareaRef.current.scrollHeight), 300)}px`;
    }
  };

  const loadSampleContent = () => {
    setState(prev => ({ 
      ...prev, 
      content: SAMPLE_CONTENT,
      error: null 
    }));
    
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(Math.max(150, textareaRef.current.scrollHeight), 300)}px`;
    }
  };

  const extractClaims = async (content: string): Promise<Claim[]> => {
    const response = await fetch('/api/extractclaims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });

    if (!response.ok) {
      throw new Error('Failed to extract claims');
    }

    const data = await response.json();
    return data.claims;
  };

  const searchWebSources = async (claim: string) => {
    const response = await fetch('/api/groundingsearch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: claim })
    });

    if (!response.ok) {
      throw new Error('Failed to search web sources');
    }

    const data = await response.json();
    return data.results;
  };

  const verifyClaim = async (claim: Claim, webSources: WebSearchResult[]): Promise<VerificationResult> => {
    const response = await fetch('/api/verifyclaims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        claim: claim.claim,
        original_text: claim.original_text,
        web_sources: webSources
      })
    });

    if (!response.ok) {
      throw new Error('Failed to verify claim');
    }

    const data = await response.json();
    return data.result;
  };

  const handleFactCheck = async () => {
    if (state.content.length < 50) {
      setState(prev => ({ 
        ...prev, 
        error: 'Content must be at least 50 characters long' 
      }));
      return;
    }

    setState(prev => ({ 
      ...prev, 
      isLoading: true, 
      error: null,
      claims: [],
      verificationResults: [],
      currentStep: 'extracting'
    }));

    try {
      // Step 1: Extract claims
      setState(prev => ({ ...prev, currentStep: 'extracting' }));
      const claims = await extractClaims(state.content);
      
      if (claims.length === 0) {
        setState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: 'No verifiable claims found in the content' 
        }));
        return;
      }

      setState(prev => ({ ...prev, claims, currentStep: 'searching' }));

      console.log('@@@Claims:', claims);

      // Step 2: Search web sources for each claim
      const searchPromises = claims.map(async (claim) => {
        try {
          return await searchWebSources(claim.claim);
        } catch (error) {
          console.error(`Failed to search for claim: ${claim.claim}`, error);
          return [];
        }
      });

      const webSourcesResults = await Promise.all(searchPromises);

      // Step 3: Verify claims against web sources
      setState(prev => ({ ...prev, currentStep: 'verifying' }));

      const verificationPromises = claims.map(async (claim, index) => {
        try {
          const webSources = webSourcesResults[index] || [];
          if (webSources.length === 0) {
            return {
              claim: claim.claim,
              assessment: 'Insufficient Information' as const,
              summary: 'No relevant web sources found to verify this claim.',
              fixed_original_text: claim.original_text,
              confidence_score: 0,
              web_sources: []
            };
          }
          return await verifyClaim(claim, webSources);
        } catch (error) {
          console.error(`Failed to verify claim: ${claim.claim}`, error);
          return {
            claim: claim.claim,
            assessment: 'Insufficient Information' as const,
            summary: 'Failed to verify this claim due to an error.',
            fixed_original_text: claim.original_text,
            confidence_score: 0,
            web_sources: []
          };
        }
      });

      const verificationResults = await Promise.all(verificationPromises);

      // Filter out claims with insufficient information
      const validResults = verificationResults.filter(result => 
        result.assessment !== 'Insufficient Information'
      );

      setState(prev => ({ 
        ...prev, 
        verificationResults: validResults,
        isLoading: false,
        currentStep: 'complete'
      }));

    } catch (error) {
      console.error('Fact checking error:', error);
      setState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: 'Failed to process content. Please try again.' 
      }));
    }
  };

  const handleClaimSelect = useCallback((claim: string) => {
    // This will be used by child components to highlight selected claims
    console.log('Selected claim:', claim);
  }, []);


  return (
    <div className={`max-w-6xl mx-auto p-6 space-y-8 ${className}`}>
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-3">
          <Shield className="w-8 h-8 text-blue-500" />
          <h1 className="text-4xl font-bold text-gray-900">
            Verify text
          </h1>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Identify and verify factual claims in your content using AI-powered analysis and real-time web search verification.
        </p>
      </div>

      {/* Input Section */}
      <div className="bg-white rounded-lg border p-6 space-y-4">
        <div className="flex items-center justify-between">
          <label htmlFor="content" className="text-lg font-semibold text-gray-900">
            Enter Content to Fact-Check
          </label>
          <button
            onClick={loadSampleContent}
            className="flex items-center space-x-2 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Load Sample</span>
          </button>
        </div>
        
        <textarea
          ref={textareaRef}
          id="content"
          value={state.content}
          onChange={handleTextareaChange}
          placeholder="Paste or type the content you want to fact-check here..."
          className="w-full p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          style={{ minHeight: '150px', maxHeight: '300px' }}
          disabled={state.isLoading}
        />
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">
            {state.content.length} characters (minimum 50)
          </span>
          <button
            onClick={handleFactCheck}
            disabled={state.isLoading || state.content.length < 50}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
          >
            {state.isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Fact-Check Content</span>
              </>
            )}
          </button>
        </div>

        {state.error && (
          <div className="flex items-center space-x-2 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <span className="text-red-700">{state.error}</span>
          </div>
        )}
      </div>

      {/* Loading State */}
      {state.isLoading && (
        <div className="bg-white rounded-lg border p-6">
          <LoadingMessages currentStep={state.currentStep} />
        </div>
      )}

      {/* Results Section */}
      {state.verificationResults.length > 0 && (
        <div className="space-y-6">
          {/* Summary Stats */}
          <div className="bg-white rounded-lg border p-6">
            <h2 className="text-xl font-semibold mb-4">Fact-Check Results</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-3 p-4 bg-green-50 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <div>
                  <div className="font-semibold text-green-800">
                    {state.verificationResults.filter(r => r.assessment === 'True').length}
                  </div>
                  <div className="text-sm text-green-600">Verified Claims</div>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-4 bg-red-50 rounded-lg">
                <XCircle className="w-6 h-6 text-red-600" />
                <div>
                  <div className="font-semibold text-red-800">
                    {state.verificationResults.filter(r => r.assessment === 'False').length}
                  </div>
                  <div className="text-sm text-red-600">Refuted Claims</div>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-4 bg-blue-50 rounded-lg">
                <AlertCircle className="w-6 h-6 text-blue-600" />
                <div>
                  <div className="font-semibold text-blue-800">
                    {state.claims.length - state.verificationResults.length}
                  </div>
                  <div className="text-sm text-blue-600">Insufficient Info</div>
                </div>
              </div>
            </div>
          </div>

          {/* Claims List */}
          <ClaimsListResult
            claims={state.claims}
            verificationResults={state.verificationResults}
            onClaimSelect={handleClaimSelect}
            selectedClaim={null}
          />
        </div>
      )}
    </div>
  );
}
