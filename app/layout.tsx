import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Gemini Verify - AI-Powered Fact Checking",
  description: "Identify and verify factual claims in your content using AI-powered analysis and real-time web search verification. Built with Gemini and grounding search technology.",
  keywords: ["fact checking", "AI", "hallucination detection", "content verification", "Gemini", "grounding search"],
      authors: [{ name: "Gemini Verify" }],
  viewport: "width=device-width, initial-scale=1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <header className="flex items-center justify-between p-6 bg-white shadow-md">
          <h1 className="text-2xl font-bold text-gray-800">
            <Link href="/" className="text-gray-800 hover:text-blue-600">
              Gemini Verify
            </Link>
          </h1>
          <nav>
            <ul className="flex space-x-4">
              <li>
                <Link
                  href="/"
                  className="px-4 py-2 rounded-lg font-semibold transition-colors duration-150
                             bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white
                             focus:outline-none focus:ring-2 focus:ring-blue-400"
                >
                  Verify Text
                </Link>
              </li>
              <li>
                <Link
                  href="/verify-art"
                  className="px-4 py-2 rounded-lg font-semibold transition-colors duration-150
                             bg-green-50 text-green-700 hover:bg-green-600 hover:text-white
                             focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  Verify Art
                </Link>
              </li>
            </ul>
          </nav>
        </header>
        <main className="container mx-auto p-6">
          {children}
        </main>
      </body>
    </html>
  );
}
