import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { ExtractClaimsRequestSchema, ExtractClaimsResponseSchema, ClaimSchema } from '@/app/types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validatedBody = ExtractClaimsRequestSchema.parse(body);
    
    const prompt = `You are a fact-checking assistant. Extract verifiable factual claims from the following text. Focus on statements that can be objectively verified through web search.

Text to analyze:
${validatedBody.content}

Instructions:
1. Extract only factual claims that can be verified through web search
2. A claim is not necessarily a sentence, it can be a phrase or a part of a sentence. Disaggregate text into conceptual/semantic claims individually
3. Exclude opinions, subjective statements, and claims that cannot be verified
4. For each claim, provide the exact portion of original text containing it
5. Focus on major claims if the text is lengthy
6. Avoid duplicate or very similar claims
7. IMPORTANT: Ensure claims include proper context and pronouns. Do not split sentences too literally.
   - Include subjects to replace pronouns (it, they, this, that, etc.) in claims when they refer to something in the entirety of the text
   - Maintain the full context needed to understand what any individual claim is about
   - Example: Instead of "It was built by multiple dynasties", use "The Great Wall of China was built by multiple dynasties"
   - Example: Instead of "It is visible from space", use "The Great Wall of China is visible from space with the naked eye"
   - This helps distinguis the 'original text' from the 'claim' which contains relevant semantic content to post process.
8. Each claim should be self-contained and understandable without needing to reference other parts of the text

If no verifiable claims are found, return an empty array.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              claim: {
                type: Type.STRING,
              },
              original_text: {
                type: Type.STRING,
              },
            },
            propertyOrdering: ["claim", "original_text"],
          },
        },
      },
    });
    
    const text = response.text || '';
    
    console.log('Raw AI response:', text);
    
    // Parse the JSON response
    let claims: unknown;
    try {
      claims = JSON.parse(text);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      console.error('Raw response that failed to parse:', text);
      const errorMessage = parseError instanceof Error ? parseError.message : 'Unknown parse error';
      throw new Error(`Failed to parse AI response as JSON: ${errorMessage}`);
    }
    
    // Ensure claims is an array
    if (!Array.isArray(claims)) {
      console.error('AI response is not an array:', claims);
      throw new Error('AI response is not an array');
    }
    
    // Validate each claim
    const validatedClaims = claims.map((claim: unknown) => ClaimSchema.parse(claim));
    
    // Remove duplicates based on claim content
    const uniqueClaims = validatedClaims.filter((claim, index, self) => 
      index === self.findIndex(c => c.claim.toLowerCase() === claim.claim.toLowerCase())
    );
    
    const responseData = ExtractClaimsResponseSchema.parse({
      claims: uniqueClaims
    });
    
    return NextResponse.json(responseData);
    
  } catch (error) {
    console.error('Error in extractclaims:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: 'Failed to extract claims', details: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
