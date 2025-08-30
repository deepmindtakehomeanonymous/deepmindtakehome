'use client';

import React from 'react';
import { CheckCircle, XCircle, AlertCircle, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { ClaimsListResultProps } from '../types';

export default function ClaimsListResult({ 
  claims, 
  verificationResults, 
}: ClaimsListResultProps) {
  const [expandedClaims, setExpandedClaims] = React.useState<Set<string>>(new Set());

  const toggleClaimExpansion = (claim: string) => {
    const newExpanded = new Set(expandedClaims);
    if (newExpanded.has(claim)) {
      newExpanded.delete(claim);
    } else {
      newExpanded.add(claim);
    }
    setExpandedClaims(newExpanded);
  };

  const getStatusIcon = (assessment: string) => {
    switch (assessment) {
      case 'True':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'False':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  const getStatusBadge = (assessment: string) => {
    switch (assessment) {
      case 'True':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            Verified
          </span>
        );
      case 'False':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            Refuted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            Insufficient Info
          </span>
        );
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getConfidenceLabel = (score: number) => {
    if (score >= 80) return 'High';
    if (score >= 60) return 'Medium';
    return 'Low';
  };

  return (
    <div className="bg-white rounded-lg border p-6">
      <h2 className="text-xl font-semibold mb-6">Detailed Claims Analysis</h2>
      
      <div className="space-y-4">
        {claims.map((claim, index) => {
          const verificationResult = verificationResults.find(r => r.claim === claim.claim);
          const isExpanded = expandedClaims.has(claim.claim);
          
          return (
            <div key={index} className="border border-gray-200 rounded-lg overflow-hidden">
              <div 
                className="p-4 bg-gray-50 hover:bg-gray-100 cursor-pointer transition-colors"
                onClick={() => toggleClaimExpansion(claim.claim)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(verificationResult?.assessment || 'Insufficient Information')}
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 line-clamp-2">
                        {claim.claim}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {claim.original_text}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    {verificationResult && (
                      <>
                        {getStatusBadge(verificationResult.assessment)}
                        <div className="text-right">
                          <div className={`text-sm font-medium ${getConfidenceColor(verificationResult.confidence_score)}`}>
                            {verificationResult.confidence_score}%
                          </div>
                          <div className="text-xs text-gray-500">
                            {getConfidenceLabel(verificationResult.confidence_score)} Confidence
                          </div>
                        </div>
                      </>
                    )}
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>
              </div>
              
              {isExpanded && verificationResult && (
                <div className="p-4 border-t border-gray-200">
                  <div className="space-y-4">
                    {/* Assessment Summary */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Assessment Summary</h4>
                      <p className="text-gray-700 leading-relaxed">
                        {verificationResult.summary}
                      </p>
                    </div>
                    
                    {/* Corrected Text (if false) */}
                    {verificationResult.assessment === 'False' && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Corrected Version</h4>
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-green-800">
                            {verificationResult.fixed_original_text}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {/* Source Links */}
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Verification Sources</h4>
                      <div className="space-y-2">
                        {verificationResult.web_sources && verificationResult.web_sources.length > 0 ? (
                          verificationResult.web_sources.map((source, sourceIndex) => (
                            <div key={sourceIndex} className="flex items-center space-x-2 text-sm">
                              <ExternalLink className="w-4 h-4 text-blue-600 flex-shrink-0" />
                              <a 
                                href={source.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 hover:underline truncate"
                                title={source.url}
                              >
                                {source.text}
                              </a>
                            </div>
                          ))
                        ) : (
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <ExternalLink className="w-4 h-4" />
                            <span>No web sources available</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {claims.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p>No claims found in the content</p>
        </div>
      )}
    </div>
  );
}
