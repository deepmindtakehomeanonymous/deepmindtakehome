import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { VerifyClaimsRequestSchema, VerifyClaimsResponseSchema, VerificationResultSchema } from '@/app/types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate request body
    const validatedBody = VerifyClaimsRequestSchema.parse(body);
    
    const prompt = `You are a fact-checking expert. Analyze the following claim against the provided web sources to determine its accuracy.

CLAIM: "${validatedBody.claim}"
ORIGINAL TEXT: "${validatedBody.original_text}"

WEB SOURCES:
${validatedBody.web_sources.map((source, index) => 
  `${index + 1}. ${source.text}\n   URL: ${source.url}`
).join('\n\n')}

Instructions:
1. Carefully analyze the claim against the provided web sources
2. Determine if the claim is True, False, or if there is Insufficient Information
3. Provide a detailed summary explaining your assessment
4. If the claim is False, provide a corrected version
5. Assign a confidence score from 0-100 based on the quality and relevance of sources`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            claim: {
              type: Type.STRING,
            },
            assessment: {
              type: Type.STRING,
            },
            summary: {
              type: Type.STRING,
            },
            fixed_original_text: {
              type: Type.STRING,
            },
            confidence_score: {
              type: Type.NUMBER,
            },
          },
          propertyOrdering: ["claim", "assessment", "summary", "fixed_original_text", "confidence_score"],
        },
      },
    });
    
    const text = response.text || '';
    
    // Parse the JSON response
    let verificationResult;
    try {
      verificationResult = JSON.parse(text);
    } catch (parseError) {
      throw new Error('Failed to parse AI response as JSON', { cause: parseError });
    }
    
    // Add web sources to the verification result
    verificationResult.web_sources = validatedBody.web_sources;
    
    // Validate the verification result
    const validatedResult = VerificationResultSchema.parse(verificationResult);
    
    const responseData = VerifyClaimsResponseSchema.parse({
      result: validatedResult
    });
    
    return NextResponse.json(responseData);
    
  } catch (error) {
    console.error('Error in verifyclaims:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: 'Failed to verify claim', details: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
