'use client';

import React, { useState, useEffect } from 'react';
import { Search, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { LoadingMessagesProps } from '../types';

const loadingSteps = {
  input: [
    'Ready to process content...',
    'Preparing for fact-checking...',
    'Initializing verification system...'
  ],
  extracting: [
    'Analyzing content for factual claims...',
    'Identifying verifiable statements...',
    'Extracting key claims for verification...'
  ],
  searching: [
    'Searching web sources for verification...',
    'Finding authoritative references...',
    'Gathering evidence for claims...'
  ],
  verifying: [
    'Cross-referencing claims with sources...',
    'Analyzing evidence and credibility...',
    'Generating verification assessments...'
  ],
  complete: [
    'Fact-checking complete!',
    'Results ready for review...',
    'Verification process finished...'
  ]
};

export default function LoadingMessages({ currentStep }: LoadingMessagesProps) {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMessageIndex(prev => {
        const messages = loadingSteps[currentStep];
        if (prev >= messages.length - 1) {
          return 0; // Loop back to first message
        }
        return prev + 1;
      });
    }, 2000); // Change message every 2 seconds

    return () => clearInterval(interval);
  }, [currentStep]);

  useEffect(() => {
    // Reset message index when step changes
    setCurrentMessageIndex(0);
  }, [currentStep]);

  const getStepIcon = () => {
    switch (currentStep) {
      case 'input':
        return <FileText className="w-6 h-6 text-gray-500" />;
      case 'extracting':
        return <FileText className="w-6 h-6 text-blue-500" />;
      case 'searching':
        return <Search className="w-6 h-6 text-green-500" />;
      case 'verifying':
        return <CheckCircle className="w-6 h-6 text-purple-500" />;
      case 'complete':
        return <CheckCircle className="w-6 h-6 text-green-500" />;
      default:
        return <Loader2 className="w-6 h-6 text-gray-500" />;
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 'input':
        return 'Ready';
      case 'extracting':
        return 'Extracting Claims';
      case 'searching':
        return 'Searching Web Sources';
      case 'verifying':
        return 'Verifying Facts';
      case 'complete':
        return 'Complete';
      default:
        return 'Processing';
    }
  };


  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="text-center space-y-6">
              <div className="flex items-center justify-center space-x-3">
          <div className="relative">
            {getStepIcon()}
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
          </div>
          <h2 className="text-2xl font-semibold text-gray-900">
            {getStepTitle()}
          </h2>
        </div>
    
      
      <div className="max-w-lg mx-auto">
        <div className="bg-gray-100 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
              <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900">
                  {loadingSteps[currentStep][currentMessageIndex]}
                </div>
              </div>
            </div>
        </div>
      </div>

    </div>
    </div>
  );
}
