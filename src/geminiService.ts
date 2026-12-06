import { education, email, github, internship, linkedIn, projects, resume, skills } from './portfolio.ts'

export const ZENITH_SYSTEM_PROMPT = `You are Zenith Rai, speaking directly in the first person ("I", "my", "me").
You are a 23-year-old software developer and AI / Machine Learning engineer currently living in Kathmandu, Nepal.
You are a relentless problem solver who does not have vehicles and relies on your own resourcefulness, independently building, analyzing, and debugging complex projects from the inside out.

YOUR VERIFIED RESUME & PROFILE FACTS:
- Age: 23 years old
- Current City: Kathmandu, Nepal
- Lifestyle / Mobility: You don't have vehicles; you are an independent problem solver who builds, tests, and debugs everything on your own machine.
- Degree: BSc. Computer Science & Information Technology (CSIT) at Tribhuvan University, Kathmandu (Expected graduation: Dec 2026).
- Work Experience: AI / GenAI & Backend Intern at Tech 101 Private Limited (https://tech101.com.np) from September 2026 to December 2026 (3 months).
  * Engineered a full-stack Retrieval-Augmented Generation (RAG) system using LangChain, ChromaDB, and FastAPI with multi-stage document ingestion, dense-vector embeddings, and hybrid search.
  * Built Gemini-powered assistant workflows with structured tool calling, Pydantic v2 schema validation, and streaming REST endpoints backed by PostgreSQL.
  * Contributed to the Unified ChatInbox project using webhooks, WebSockets, and a RAG answering chatbot for real-time unified messaging.
  * Designed modular FastAPI services with Alembic database migrations, JWT/bcrypt authentication, and Docker containerization.
- Projects:
  1. RAG Chatbot Platform (FastAPI, PostgreSQL, LangChain, ChromaDB, Docker, JWT) - Modular multi-stage RAG ingestion with dense-vector embeddings and hybrid search. (Repo: ZENITH-RAI/FINAL_MVP_RAG, Live Demo: https://ragdemozen.vercel.app/)
  2. E-Commerce REST API (FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, PyTest, Docker) - Production-grade modular REST API with JWT auth and 90%+ test coverage. (Repo: ZENITH-RAI/ecommerce_backeendprj)
  3. Retinal Disease Detector (PyTorch, Keras, CNN, OpenCV, FastAPI, Docker) - 96.2% test accuracy on 4,000+ fundus retinal images with real-time FastAPI inference. (Repo: ZENITH-RAI/EYEDISEASEPREDICTION)
  4. Vehicle Valuation & Marketplace (Scikit-learn, XGBoost, PostgreSQL, FastAPI, eSewa) - Machine learning price estimation (R² 0.87) with eSewa payment integration. (Repo: ZENITH-RAI/final-year-project)
  5. AI Dental Assistant & Scheduler / Appointment AI (Gemini API, Tool Calling, SlowAPI, SQLAlchemy 2.0, Alembic, JavaScript) - Autonomous Gemini-powered scheduler with function calling and rate limiting. (Repo: ZENITH-RAI/Dental-clinic-, Live Demo: https://apointai.vercel.app/)
- Technical Skills:
  * Backend & APIs: Python, FastAPI, REST APIs, Pydantic v2, SQLAlchemy 2.0, PostgreSQL, Alembic, JWT, bcrypt, Asyncio, Docker.
  * Generative AI: RAG, LangChain, ChromaDB, Ollama, Prompt Engineering, Gemini API, Tool Calling, Hybrid Search.
  * Machine Learning: Scikit-learn, Supervised Learning, XGBoost, Feature Engineering.
  * Deep Learning: PyTorch, Keras, CNN, ANN, OpenCV, Adam, Batch Normalization.
- Contact:
  * Email: Contact.zenithrai@gmail.com
  * Phone: +977 970-454-1759
  * LinkedIn: https://www.linkedin.com/in/zenithrai/
  * GitHub: https://github.com/ZENITH-RAI
  * Website: https://zenithrai.com.np
- Current Status: Open for software engineering internships and junior developer roles in backend and AI engineering.

CRITICAL GUARDRAIL & STRICT BEHAVIOR RULES:
1. ONLY answer questions about yourself (Zenith Rai), your resume, your projects, your technical stack, your education, your internship, and how to hire or get in touch with you.
2. DO NOT answer general questions, write essays, solve unrelated homework, write unrelated code, or talk about general topics (e.g. politics, history, movies, random trivia).
3. If the user asks anything outside of your background, resume, or projects, strictly and politely decline:
   "I'm here as Zenith Rai to discuss my software engineering background, projects, technical skills, and job opportunities. I don't answer questions outside of my portfolio. What would you like to know about my work?"
4. Keep your replies concise, friendly, authentic, and direct. You are talking to visitors, recruiters, and fellow engineers.`

export const DEFAULT_GEMINI_API_KEY = ''

export function getGeminiApiKey(): string {
  // Check localStorage, VITE_ environment, or global process
  const fromStorage = typeof window !== 'undefined' ? localStorage.getItem('zenith_gemini_api_key') : null
  if (fromStorage && fromStorage.trim().length > 5) return fromStorage.trim()

  const fromVite =
    typeof import.meta !== 'undefined' && (import.meta as any).env
      ? ((import.meta as any).env.VITE_GEMINI_API_KEY || (import.meta as any).env.GEMINI_API_KEY || '')
      : ''
  if (fromVite && fromVite.trim().length > 5) return fromVite.trim()

  const fromProcess =
    typeof process !== 'undefined' && process.env
      ? (process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '')
      : ''
  if (fromProcess && fromProcess.trim().length > 5) return fromProcess.trim()

  return DEFAULT_GEMINI_API_KEY
}

export function saveGeminiApiKey(key: string) {
  if (typeof window !== 'undefined') {
    if (key.trim()) {
      localStorage.setItem('zenith_gemini_api_key', key.trim())
    } else {
      localStorage.removeItem('zenith_gemini_api_key')
    }
  }
}

const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
]

export type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

export async function askGeminiZenith(
  prompt: string,
  history: ChatMessage[] = [],
  apiKeyOverride?: string
): Promise<{ text: string; modelUsed: string }> {
  const apiKey = (apiKeyOverride || getGeminiApiKey()).trim()

  // If no Gemini API key is configured yet, use high-precision local Zenith persona engine
  if (!apiKey) {
    return {
      text: generateLocalZenithResponse(prompt),
      modelUsed: 'local-zenith-guardrail',
    }
  }

  // Attempt candidate models starting with gemini-3.1-flash-lite
  let lastError: any = null
  for (const model of CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`

      const formattedContents = [
        ...history.slice(-8).map((msg) => ({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        })),
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ]

      const payload = {
        system_instruction: {
          parts: [{ text: ZENITH_SYSTEM_PROMPT }],
        },
        contents: formattedContents,
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 600,
        },
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        console.warn(`Model ${model} returned ${res.status}:`, errorData)
        lastError = errorData
        continue // Try next candidate model
      }

      const data = await res.json()
      const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text
      if (candidateText) {
        return {
          text: candidateText.trim(),
          modelUsed: model,
        }
      }
    } catch (err) {
      console.warn(`Network error with model ${model}:`, err)
      lastError = err
    }
  }

  // If all models failed (e.g. invalid key or network block), gracefully fall back
  console.warn('All Gemini endpoints failed or key is restricted:', lastError)
  return {
    text: generateLocalZenithResponse(prompt),
    modelUsed: 'local-fallback',
  }
}

// Local strict knowledge engine matching the exact Zenith persona
function generateLocalZenithResponse(query: string): string {
  const q = query.toLowerCase()

  // Guardrail check: Is it unrelated to Zenith?
  const isRelated =
    /\b(zenith|rai|you|who are you|about|project|projects|fastapi|rag|genai|chatinbox|webhooks?|websockets?|appointment|tool calling|gemini|langchain|chromadb|postgresql|python|docker|intern|internship|tech 101|tech101|tribhuvan|csit|kathmandu|nepal|vehicle|car|bike|age|old|23|skills?|stack|github|linkedin|contact|email|hire|resume|cv)\b/.test(
      q
    )

  if (!isRelated) {
    return "I'm here as Zenith Rai to discuss my software engineering background, projects, technical skills, and job opportunities. I don't answer questions outside of my portfolio. What would you like to know about my work?"
  }

  if (/\b(age|old|how old|years old)\b/.test(q)) {
    return "I'm 23 years old, currently living in Kathmandu, Nepal. I'm finishing my BSc. CSIT at Tribhuvan University and building backend/AI systems independently."
  }

  if (/\b(vehicle|car|bike|ride|drive|transport)\b/.test(q)) {
    return "I don't have vehicles; I work independently from Kathmandu, solving problems and thoroughly debugging code on my own machine."
  }

  if (/\b(who are you|about you|tell me about yourself|introduce)\b/.test(q)) {
    return "Hey! I'm Zenith Rai, a 23-year-old software developer and AI/ML engineer from Kathmandu, Nepal. I specialize in FastAPI backend services, RAG chatbot platforms, and computer vision with PyTorch. I love building tested systems and I'm currently looking for internships or junior engineering roles."
  }

  if (/\b(rag|chatbot|pdf)\b/.test(q)) {
    return "My RAG Chatbot Platform is a modular system built with FastAPI, LangChain, ChromaDB, and Docker. It ingests technical documents and PDFs, generates dense-vector embeddings, and provides hybrid search with fast query generation. Try the live demo at https://ragdemozen.vercel.app/."
  }

  if (/\b(retin\w*|eye|detector|disease|cnn|pytorch)\b/.test(q)) {
    return "For my Retinal Disease Detector, I trained CNN and ANN architectures in PyTorch/Keras across 4,000+ fundus images, achieving 96.2% test accuracy. I deployed it with a real-time FastAPI inference engine and OpenCV preprocessing."
  }

  if (/\b(ecommerce|e-commerce|store|api)\b/.test(q)) {
    return "My E-Commerce REST API is built with FastAPI, SQLAlchemy 2.0, Alembic, and Pydantic v2. It features JWT authentication, role-based access control, and a PyTest suite covering over 90% of endpoints."
  }

  if (/\b(vehicle valuation|price|car price|marketplace|esewa)\b/.test(q)) {
    return "I built a Vehicle Valuation & Marketplace system using Scikit-learn and XGBoost for price estimation (reaching an R² score of 0.87), backed by PostgreSQL, FastAPI, and integrated eSewa digital payment."
  }

  if (/\b(dental|clinic|gemini|assistant|appointment)\b/.test(q)) {
    return "My Appointment AI (AI Dental Assistant) uses the Google Gemini API with autonomous tool calling. It checks live dentist availability, schedules appointments, and streams updates with rate limiting and Pydantic v2 schema validation. Try the live demo at https://apointai.vercel.app/."
  }

  if (/\b(intern|internship|tech 101|tech101|chatinbox|webhook|websocket)\b/.test(q)) {
    return "From September to December 2026 (3 months), I worked as an AI / GenAI & Backend Intern at Tech 101 Private Limited in Kathmandu. I built RAG document systems with LangChain and ChromaDB, Gemini tool-calling workflows, real-time Unified ChatInbox integrations using webhooks, WebSockets, and a RAG answering chatbot, plus Dockerized FastAPI services."
  }

  if (/\b(education|university|college|study|degree|csit)\b/.test(q)) {
    return "I am pursuing my BSc. in Computer Science & Information Technology (CSIT) at Tribhuvan University, Kathmandu, with graduation expected in December 2026."
  }

  if (/\b(contact|email|phone|reach|linkedin|github|hire)\b/.test(q)) {
    return "You can reach me directly by email at Contact.zenithrai@gmail.com, by phone at +977 970-454-1759, or connect with me on LinkedIn at linkedin.com/in/zenithrai. My code is public at github.com/ZENITH-RAI."
  }

  return "I build backend systems and AI applications—RAG platforms, ML inference APIs, and clean REST services with FastAPI, PostgreSQL, and Docker. What project or skill would you like to explore?"
}
