import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// Interface for Brave API response structure
interface BraveApiResult {
  title?: string;
  url?: string;
  source?: string;
  properties?: {
    url?: string;
  };
  thumbnail?: {
    src?: string;
  };
}

// Interface for processed search results with base64 images
interface ProcessedSearchResult {
  title: string;
  url: string;
  image: string;
  source: string;
  base64Image?: string;
  mimeType?: string;
}

// Function to download image and convert to base64
async function downloadImageAsBase64(imageUrl: string): Promise<{ base64: string; mimeType: string } | null> {
  try {
    console.log('📥 Downloading image:', imageUrl);
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      console.log('❌ Failed to download image:', response.status, response.statusText);
      return null;
    }
    
    const buffer = await response.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';
    
    console.log('✅ Successfully downloaded and converted image to base64');
    return { base64, mimeType };
  } catch (error) {
    console.error('❌ Error downloading image:', error);
    return null;
  }
}

// Custom function to search for images using Brave API
async function searchImages(query: string): Promise<ProcessedSearchResult[]> {
  const params = new URLSearchParams({
    q: query,
    safesearch: 'off',
    count: '3' //3 images per search
  });

  const braveResponse = await fetch(`https://api.search.brave.com/res/v1/images/search?${params}`, {
    method: 'get',
    headers: {
      'Accept': 'application/json',
      'Accept-Encoding': 'gzip',
      'x-subscription-token': process.env.BRAVE_API_KEY!,
    },
  });

  if (!braveResponse.ok) {
    throw new Error('Brave search failed');
  }

  const braveResults = await braveResponse.json();

  // Parse the results according to Brave API structure
  const results = braveResults.results || [];
  const parsedResults = results.map((result: BraveApiResult) => {
    const imageUrl = result.properties?.url || result.thumbnail?.src || '';
    console.log('📸 Image URL for', result.title, ':', imageUrl);
    return {
      title: result.title || 'Untitled',
      url: result.url || '',
      image: imageUrl,
      source: result.source || ''
    };
  });
  
  console.log('Parsed', parsedResults.length, 'search results');
  
  // Download and convert images to base64
  const processedResults: ProcessedSearchResult[] = [];
  for (const result of parsedResults) {
    if (result.image) {
      const imageData = await downloadImageAsBase64(result.image);
      if (imageData) {
        processedResults.push({
          ...result,
          base64Image: imageData.base64,
          mimeType: imageData.mimeType
        });
      } else {
        // Keep the result even if image download fails
        processedResults.push(result);
      }
    } else {
      processedResults.push(result);
    }
  }
  
  console.log('✅ Successfully processed', processedResults.filter(r => r.base64Image).length, 'images with base64 data');
  return processedResults;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;
    
    if (!imageFile) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    // Convert image to base64
    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString('base64');
    const mimeType = imageFile.type;

    const imagePart = {
      inlineData: {
        data: base64Image,
        mimeType: mimeType
      }
    };

    // First, let the LLM analyze the image and generate a search query
    const queryPrompt = `Analyze this image and create a search query to find the original artwork on the web. 
    If this appears to be a famous artwork, identify it and look for that online. If it's a modified or fake version, describe what the original should look like.
    Return only a concise search query (max 10 words) that would help find the original artwork. Don't reason.`;
    
    const queryResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [queryPrompt, imagePart]
    });
    const searchQuery = queryResponse.text?.trim() || '';

    // Search for similar images using Brave API
    let searchResults: ProcessedSearchResult[] = [];
    if (searchQuery) {
      searchResults = await searchImages(searchQuery);
    }

    // Prepare content parts for Gemini - include uploaded image and search result images
    const contentParts: Array<{ inlineData: { data: string; mimeType: string } }> = [];
    
    // Add the uploaded image
    contentParts.push(imagePart);
    
    // Add search result images as image parts
    const searchResultImages = searchResults.filter(result => result.base64Image);
    searchResultImages.forEach((result) => {
      contentParts.push({
        inlineData: {
          data: result.base64Image!,
          mimeType: result.mimeType || 'image/jpeg'
        }
      });
    });

    // Now provide the search results to the LLM for final analysis with structured output
    const finalPrompt = `Compare the uploaded image (first image) with these search result images for similar artwork:

Search Results:
${searchResults.map((result, index) => 
  `${index + 1}. ${result.title} - Webpage: ${result.url} - Source: ${result.source}${result.base64Image ? ' (image provided)' : ' (image not available)'}`
).join('\n')}

You have access to the uploaded image and ${searchResultImages.length} search result images for direct visual comparison.

Analyze if the uploaded image is:
1. A genuine photograph/scan of an original artwork
2. A fake/modified version of the artwork
3. A completely different image

Please provide your analysis in the following JSON format:

{
  "analysis": "Brief, concise analysis (2-3 sentences max) of what the image appears to be and your assessment",
  "authentic": true/false,
  "confidence": 85,
  "artworkName": "name or description of the ORIGINAL artwork if identifiable (not the 'modified' version)",
  "modifications": "specific details about any modifications or inconsistencies, or 'none' if authentic",
  "comparisonImage": "URL of the search result image that best matches, or 'none' if no good match",
  "searchQuery": "${searchQuery}"
}

Use direct visual comparison between the uploaded image and the search result images to make your assessment. Keep the analysis concise and to the point. Return ONLY the JSON object, no additional text.`;

    const finalResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-image-preview",
      contents: [finalPrompt, ...contentParts],
    });
    
    const analysisText = finalResponse.text || '';
    
    console.log('Raw AI response:', analysisText);
    
    // Parse the JSON response
    let analysis: {
      analysis: string;
      isAuthentic: boolean;
      confidence: number;
      artworkName: string;
      modifications: string;
      comparisonImageUrl: string;
      searchQuery: string;
    };
    
    try {
      // Extract JSON from the response (handle cases where there might be extra text)
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      
      const parsedAnalysis = JSON.parse(jsonMatch[0]);
      
      analysis = {
        analysis: parsedAnalysis.analysis || 'Analysis not provided',
        isAuthentic: parsedAnalysis.authentic === true,
        confidence: parseInt(parsedAnalysis.confidence?.toString() || '0'),
        artworkName: parsedAnalysis.artworkName || 'Unknown artwork',
        modifications: parsedAnalysis.modifications || 'none',
        comparisonImageUrl: parsedAnalysis.comparisonImage || 'none',
        searchQuery: parsedAnalysis.searchQuery || searchQuery || 'No search query'
      };
    } catch (parseError) {
      console.error('Parse error:', parseError);
      console.error('Raw response that failed to parse:', analysisText);
      const errorMessage = parseError instanceof Error ? parseError.message : 'Unknown parse error';
      throw new Error(`Failed to parse AI response: ${errorMessage}`);
    }

    // Generate annotated image if artwork is detected as fake
    let annotatedImageUrl = "";
    if (!analysis.isAuthentic && analysis.modifications && analysis.modifications !== "none") {
      try {
        const annotationPrompt = `Create an annotated version of this image that clearly highlights the modifications or flaws that make it fake.

      Based on the analysis: ${analysis.modifications}

      Instructions:
      1. Draw bright red bounding boxes around the specific areas that have been modified
      2. Add clear text labels pointing to each modification explaining what's wrong
      3. Focus ONLY on the problem pointed out in the analysis - DO NOT make any additional annotations whatsoever
      4. When labelling an issue, give a 3 word version of what the issue is so it can be highlighted nicely.

      The goal is to create a visual guide that clearly shows someone what makes this image fake or modified.`;

        const annotationResponse = await ai.models.generateContent({
          model: "gemini-2.5-flash-image-preview",
          contents: [annotationPrompt, imagePart]
        });

        // Extract the generated image from the response
        if (annotationResponse.candidates && annotationResponse.candidates[0] && 
            annotationResponse.candidates[0].content && annotationResponse.candidates[0].content.parts) {
          for (const part of annotationResponse.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.mimeType && part.inlineData.mimeType.startsWith('image/')) {
              // Convert base64 to data URL
              annotatedImageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
              break;
            }
          }
        }
      } catch (annotationError) {
        console.error('Failed to generate annotated image:', annotationError);
        // Continue without annotated image if generation fails
      }
    }

    return NextResponse.json({
      success: true,
      analysis: analysis,
      searchResults: searchResults,
      searchQuery: analysis.searchQuery || searchQuery,
      annotatedImageUrl: annotatedImageUrl
    });

  } catch (error) {
    console.error('Image verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify image' },
      { status: 500 }
    );
  }
}
