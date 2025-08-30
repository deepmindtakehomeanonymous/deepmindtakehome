'use client';

import { useState, useCallback } from 'react';
import Image from 'next/image';
import { ImageVerificationResult, BraveSearchResult } from '../types';

export default function VerifyArtPage() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState<ImageVerificationResult | null>(null);
  const [searchResults, setSearchResults] = useState<BraveSearchResult[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [annotatedImageUrl, setAnnotatedImageUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));
    
    if (imageFile) {
      handleImageUpload(imageFile);
    } else {
      setError('Please drop an image file');
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleImageUpload(file);
    } else if (file) {
      setError('Please select an image file');
    }
  }, []);

  const handleImageUpload = async (file: File) => {
    setError(null);
    setVerificationResult(null);
    setSearchResults([]);
    setSearchQuery('');
    setAnnotatedImageUrl('');
    
    // Create preview URL
    const previewUrl = URL.createObjectURL(file);
    setUploadedImage(previewUrl);
    
    setIsLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch('/api/verifyimage', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to verify image');
      }
      
      const data = await response.json();
      
      if (data.success) {
        setVerificationResult(data.analysis);
        setSearchResults(data.searchResults || []);
        setSearchQuery(data.searchQuery || '');
        setAnnotatedImageUrl(data.annotatedImageUrl || '');
      } else {
        setError(data.error || 'Verification failed');
      }
    } catch (err) {
      setError('Failed to verify image. Please try again.');
      console.error('Verification error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">
          Verify Art
        </h1>
        <p className="text-lg text-gray-600">
          Upload an image to verify if it&apos;s authentic artwork or a modified/fake version
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Panel */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Upload Image
          </h2>
          
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragOver 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {uploadedImage ? (
              <div className="space-y-4">
                <div className="relative w-full h-64">
                  <Image
                    src={uploadedImage}
                    alt="Uploaded image"
                    fill
                    className="object-contain rounded-lg"
                  />
                </div>
                <button
                  onClick={() => {
                    setUploadedImage(null);
                    setVerificationResult(null);
                    setSearchResults([]);
                    setSearchQuery('');
                    setAnnotatedImageUrl('');
                    setError(null);
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                >
                  Remove Image
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-lg text-gray-600">
                  Drag and drop an image here, or click to select
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className="inline-block px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors cursor-pointer"
                >
                  Choose Image
                </label>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

        </div>

        {/* Output Panel */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Verification Result
          </h2>
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <p className="text-gray-600">Analyzing image...</p>
            </div>
          ) : verificationResult ? (
            <div className="space-y-6">
              {/* Result Summary */}
              <div className={`p-4 rounded-lg ${
                verificationResult.isAuthentic 
                  ? 'bg-green-100 border border-green-400' 
                  : 'bg-red-100 border border-red-400'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <h3 className={`text-base font-semibold ${
                      verificationResult.isAuthentic ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {verificationResult.isAuthentic ? 'Authentic' : 'Fake/Modified'}
                    </h3>
                  </div>
                  <span className="text-base font-semibold text-gray-800">
                    Confidence: {verificationResult.confidence}%
                  </span>
                </div>
              </div>

              {/* Artwork Details */}
              <div className="space-y-3">
                <div>
                  <span className="text-gray-800 font-bold">Original Artwork Name: </span>
                  <br />

                  <span className="">{verificationResult.artworkName}</span>
                </div>
              </div>

              {/* Detailed Analysis */}
              <div>
                <div className="mb-2">
                  <span className="text-gray-800 font-bold">Analysis: </span>
                  <br />
                </div>
                <div className="rounded-lg">

                    {verificationResult.analysis}

                </div>
              </div>

              {/* Comparison Image */}
              {verificationResult.comparisonImageUrl && 
               verificationResult.comparisonImageUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i) && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Reference Image:</h4>
                  <div className="relative w-full h-48">
                    <Image
                      src={verificationResult.comparisonImageUrl}
                      alt="Reference image"
                      fill
                      className="object-contain rounded-lg border border-gray-300"
                      onError={(e) => {
                        console.error('Failed to load comparison image:', verificationResult.comparisonImageUrl);
                        // Hide the image container on error
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom Section - AI Flaw Detection and Reference Images */}
      {verificationResult && (
        <div className="space-y-6">
          {/* AI-Generated Flaw Detection */}
          {!verificationResult.isAuthentic && annotatedImageUrl && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">
                AI-Generated Flaw Detection
              </h2>
              <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                <div className="relative w-full h-96 mb-3">
                  <Image
                    src={annotatedImageUrl}
                    alt="AI-annotated image showing flaws"
                    fill
                    className="object-contain"
                    onError={(e) => {
                      console.error('Failed to load annotated image:', annotatedImageUrl);
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                    }}
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* Search Results - All Reference Images */}
          {searchResults.length > 0 && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">
                Reference Images Found ({searchResults.length})
              </h2>
              {searchQuery && (
                <p className="text-sm text-gray-600 mb-4">
                  Search query: &ldquo;{searchQuery}&rdquo;
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.map((result, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-3">
                    <div className="relative w-full h-32 mb-2">
                      <Image
                        src={result.image}
                        alt={result.title}
                        fill
                        className="object-cover rounded"
                        onError={(e) => {
                          console.error('Failed to load search result image:', result.image);
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                    <h5 className="font-medium text-sm text-gray-800 mb-1 line-clamp-2">
                      {result.title}
                    </h5>
                    <a 
                      href={result.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-800 underline"
                    >
                      View Source
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
