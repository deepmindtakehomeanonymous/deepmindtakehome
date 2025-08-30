import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { GroundingSearchRequestSchema, GroundingSearchResponseSchema } from '@/app/types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// Function to extract citations and URLs from grounding data
function extractGroundingData(response: { candidates?: Array<{ groundingMetadata?: { groundingChunks?: Array<{ web?: { uri?: string; title?: string } }> } }> }) {
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  
  console.log('🌐 Grounding chunks found:', chunks?.length || 0);
  
  if (!chunks) {
    return [];
  }
  
  const results: Array<{ text: string; url: string }> = [];
  
  chunks.forEach((chunk: { web?: { uri?: string; title?: string } }, index: number) => {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title;
    
    if (uri) {
      console.log(`🔗 Using URL ${index + 1}:`, uri);
      console.log(`📝 Using Title ${index + 1}:`, title);
      results.push({
        text: title || `Citation ${index + 1}`,
        url: uri,
      });
    }
  });
  
  return results;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validatedBody = GroundingSearchRequestSchema.parse(body);
    
    console.log('🔍 Searching for claim:', validatedBody.query);

    // Define the grounding tool
    const groundingTool = {
      googleSearch: {},
    };

    // Configure generation settings (without JSON response schema - not supported with tools)
    const config = {
      tools: [groundingTool],
    };

    const prompt = `Search for authoritative sources to verify this claim: "${validatedBody.query}"

    Use the Google Search grounding tool to find relevant sources and provide a comprehensive summary of what you found.

    Focus on:
    1. Reputable news sources and fact-checking websites
    2. Academic or government sources when applicable
    3. Recent and up-to-date information
    4. Sources that directly address the specific claim

    Provide a detailed summary of the search results with specific information from the sources.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config,
    });
    
    const text = response.text || '';
    console.log('📄 Raw response from Gemini:', text);
    
    // Log the full response structure for debugging
    console.log('🔍 Full response structure:', JSON.stringify(response, null, 2));
    
    // Log search entry point for debugging
    const searchEntryPoint = response.candidates?.[0]?.groundingMetadata?.searchEntryPoint;
    if (searchEntryPoint) {
      console.log('🔍 Search Entry Point:', JSON.stringify(searchEntryPoint, null, 2));
    }

    // Extract grounding data using the proper method
    let results = extractGroundingData(response);
    
    // Log web search queries if available
    const webSearchQueries = response.candidates?.[0]?.groundingMetadata?.webSearchQueries;
    if (webSearchQueries && webSearchQueries.length > 0) {
      console.log('🔍 Web search queries used:', webSearchQueries);
    }

    // If no grounding data found, create a fallback result
    if (results.length === 0) {
      console.log('⚠️ No grounding data found, using fallback');
      results = [{
        text: 'Could not automatically extract sources from grounding data.',
        url: '#'
      }];
    }

    console.log('📝 Final results count:', results.length);
    console.log('🔗 Final URLs:', results.map(r => r.url));

    // Validate each result
    const validatedResults = results.map((result: { text?: string; url?: string }) => ({
      text: result.text || 'No content available',
      url: result.url || '#'
    }));

    const responseData = GroundingSearchResponseSchema.parse({
      results: validatedResults
    });
    
    return NextResponse.json(responseData);
    
  } catch (error) {
    console.error('Error in groundingsearch:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: 'Failed to perform web search', details: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

