# Gemini Verify - AI-Powered Fact Checking

A sophisticated web application that identifies and verifies factual claims in text content using AI-powered analysis and real-time web search verification. Built on Next.js with TypeScript, it leverages Google Gemini + grounding search for claim extraction and verification.

## 🚀 Features

- **AI-Powered Claim Extraction**: Automatically identifies verifiable factual claims from text content
- **Real-Time Web Search**: Uses Gemini's grounding search to find authoritative sources
- **Fact Verification**: Analyzes claims against web sources to determine accuracy
- **Image Art Verification**: Upload images to verify if they're authentic artwork or modified/fake versions
- **Interactive Results**: Color-coded claims with detailed analysis and confidence scores
- **Modern UI**: Beautiful, responsive interface with TailwindCSS
- **Type Safety**: Full TypeScript implementation with Zod validation

## 🏗️ Architecture

### Frontend
- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: TailwindCSS with custom animations
- **UI Components**: Custom React components with Lucide React icons
- **State Management**: React hooks (useState, useEffect, useRef)

### Backend
- **API Routes**: Next.js API routes for serverless functions
- **AI Integration**: Google Gemini API with grounding search
- **Validation**: Zod schemas for type-safe API communication

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd gemini-truth-verifier
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Your Google Gemini API key | Yes |
| `BRAVE_API_KEY` | Your Brave Search API key for image search | Yes |

### Getting a Gemini API Key

1. Visit the [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Add it to your `.env.local` file

## 🎯 Usage

### Text Fact Checking
1. **Enter Content**: Paste or type the content you want to fact-check
2. **Load Sample**: Use the "Load Sample" button to test with example content
3. **Start Analysis**: Click "Fact-Check Content" to begin the verification process
4. **Review Results**: View highlighted claims, verification status, and detailed analysis
5. **Copy Corrections**: Export corrected text for false claims

### Image Art Verification
1. **Upload Image**: Drag and drop or click to upload an image of artwork
2. **Automatic Analysis**: The system analyzes the image and searches for similar artwork
3. **Verification Results**: View whether the image is authentic or modified/fake
4. **Detailed Analysis**: See confidence scores, modifications found, and reference images

## 🔄 Workflow

1. **Content Input & Validation**: User inputs text (minimum 50 characters)
2. **Claim Extraction**: AI identifies verifiable factual claims
3. **Web Search**: Finds relevant authoritative sources for each claim
4. **Fact Verification**: Analyzes claims against web sources
5. **Results Display**: Shows verification status with confidence scores

## 📊 API Endpoints

### `/api/extractclaims`
- **Method**: POST
- **Purpose**: Extract verifiable claims from text content
- **Input**: `{ content: string }`
- **Output**: `{ claims: Array<{ claim: string, original_text: string }> }`

### `/api/groundingsearch`
- **Method**: POST
- **Purpose**: Search web sources for claim verification
- **Input**: `{ query: string }`
- **Output**: `{ results: Array<{ text: string, url: string }> }`

### `/api/verifyclaims`
- **Method**: POST
- **Purpose**: Verify claims against web sources
- **Input**: `{ claim: string, original_text: string, web_sources: Array }`
- **Output**: `{ result: VerificationResult }`

### `/api/verifyimage`
- **Method**: POST
- **Purpose**: Verify if uploaded image is authentic artwork or modified/fake
- **Input**: `FormData with image file`
- **Output**: `{ success: boolean, analysis: ImageVerificationResult, searchResults: Array, searchQuery: string }`

## 🎨 UI Components

- **FactChecker**: Main application component with input and results
- **PreviewBox**: Interactive text display with highlighted claims
- **ClaimsListResult**: Detailed claims analysis with expandable sections
- **LoadingMessages**: Animated progress indicators during processing

## 🛠️ Development

### Project Structure
```
app/
├── api/                    # API routes
│   ├── extractclaims/     # Claim extraction endpoint
│   ├── groundingsearch/   # Web search endpoint
│   ├── verifyclaims/      # Fact verification endpoint
│   └── verifyimage/       # Image verification endpoint
├── components/            # React components
│   ├── FactChecker.tsx    # Main application component
│   ├── PreviewBox.tsx     # Text preview with highlights
│   ├── ClaimsListResult.tsx # Claims analysis display
│   └── LoadingMessages.tsx # Loading state component
├── types/                 # TypeScript type definitions
│   └── index.ts          # All type schemas and interfaces
├── verify-art/           # Image verification page
│   └── page.tsx          # Art verification component
├── layout.tsx            # Root layout component
├── page.tsx              # Main page component
└── globals.css           # Global styles
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically

## 🙏 Acknowledgments

- [Google Gemini](https://ai.google.dev/) for AI capabilities
- [Next.js](https://nextjs.org/) for the framework
- [TailwindCSS](https://tailwindcss.com/) for styling
- [Lucide React](https://lucide.dev/) for icons
- [Zod](https://zod.dev/) for validation
