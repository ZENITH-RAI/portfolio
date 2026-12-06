export const github = 'https://github.com/ZENITH-RAI'
export const linkedIn = 'https://www.linkedin.com/in/zenithrai/'
export const email = 'Contact.zenithrai@gmail.com'
export const resume = '/resume/Zenith_Rai_Resume.pdf'

export type InternshipDocument = {
  id: 'certificate' | 'recommendation'
  label: string
  title: string
  src: string
  fileName: string
  subtitle: string
}

export const internship = {
  role: 'AI / GenAI & Backend Intern',
  company: 'Tech 101 Private Limited',
  website: 'https://tech101.com.np',
  dates: 'September 2026 – December 2026 (3 months)',
  highlights: [
    'Engineered a full-stack Retrieval-Augmented Generation (RAG) system using LangChain, ChromaDB, and FastAPI, handling multi-stage document ingestion, dense-vector embeddings, and hybrid search for grounded Q&A.',
    'Built Gemini-powered assistant workflows with structured tool calling, Pydantic v2 schema validation, and streaming REST endpoints backed by PostgreSQL.',
    'Contributed to the Unified ChatInbox project using webhooks, WebSockets, and a RAG answering chatbot to support real-time unified messaging.',
    'Designed modular FastAPI services, managed PostgreSQL schema migrations with Alembic, implemented JWT and bcrypt authentication, and containerized deployments with Docker.',
  ],
  documents: [
    {
      id: 'certificate',
      label: 'Certificate of Completion',
      title: 'Certificate of Internship Completion',
      src: '/image/intern-data/certificate-of-completion.jpg',
      fileName: 'Zenith_Rai_Tech101_Certificate_of_Completion.jpg',
      subtitle: 'Issued 03 Dec 2026 · Tech Hundred One Pvt. Ltd.',
    },
    {
      id: 'recommendation',
      label: 'Letter of Recommendation',
      title: 'Letter of Recommendation',
      src: '/image/intern-data/letter-of-recommendation.jpg',
      fileName: 'Zenith_Rai_Tech101_Letter_of_Recommendation.jpg',
      subtitle: 'Signed 03 Dec 2026 · Marline Joshi, Project Manager / IT Head',
    },
  ] satisfies InternshipDocument[],
}

export const education = {
  degree: 'BSc. Computer Science & Information Technology',
  school: 'Tribhuvan University, Kathmandu',
  graduation: 'Expected Dec 2026',
}

export type Project = {
  tag: string
  name: string
  repo: string
  tint: string
  liveDemo?: string
  stack: string[]
  pts: string[]
}

export const projects: Project[] = [
  { tag: 'GenAI', name: 'RAG Chatbot Platform', repo: 'FINAL_MVP_RAG', tint: 'from-violet-100 to-indigo-50',
    liveDemo: 'https://ragdemozen.vercel.app/',
    stack: ['FastAPI', 'PostgreSQL', 'LangChain', 'ChromaDB', 'Docker', 'JWT'],
    pts: ['Modular RAG platform with multi-stage document ingestion, dense-vector embeddings and hybrid search across PDFs and technical docs.', 'Dockerized with Compose: separate API, cache and vector storage services; optimized query-to-generation pipeline.'] },
  { tag: 'Backend', name: 'E-Commerce REST API', repo: 'ecommerce_backeendprj', tint: 'from-sky-100 to-cyan-50',
    stack: ['FastAPI', 'SQLAlchemy 2.0', 'Alembic', 'Pydantic v2', 'PyTest', 'Docker'],
    pts: ['Modular REST API with JWT auth, bcrypt hashing and role-based access control.', 'Alembic migrations and PyTest suite covering 90%+ of endpoints.'] },
  { tag: 'Deep Learning', name: 'Retinal Disease Detector', repo: 'EYEDISEASEPREDICTION', tint: 'from-emerald-100 to-teal-50',
    stack: ['PyTorch', 'Keras', 'CNN', 'OpenCV', 'FastAPI', 'Docker'],
    pts: ['Trained CNN and ANN models on 4,000+ fundus images across four classes using transfer learning: 96.2% test accuracy.', 'FastAPI inference API with OpenCV preprocessing for real-time predictions.'] },
  { tag: 'ML', name: 'Vehicle Valuation & Marketplace', repo: 'final-year-project', tint: 'from-amber-100 to-orange-50',
    stack: ['Scikit-learn', 'XGBoost', 'PostgreSQL', 'FastAPI'],
    pts: ['Price prediction with multilinear regression reaching an R² of 0.87.', 'Marketplace API with FastAPI, PostgreSQL and eSewa payment integration.'] },
  { tag: 'AI & Tools', name: 'AI Dental Assistant & Scheduler', repo: 'Dental-clinic-', tint: 'from-rose-100 to-pink-50',
    liveDemo: 'https://apointai.vercel.app/',
    stack: ['Gemini API', 'Tool Calling', 'SlowAPI', 'SQLAlchemy 2.0', 'Alembic', 'JavaScript'],
    pts: ['Gemini-powered assistant that autonomously calls functions to check availability and book appointments.', 'Shared Pydantic v2 schemas across REST routes and LLM tools; rate limiting and a real-time streaming UI.'] },
]

export type LiveDemo = {
  id: 'rag' | 'appointment-ai'
  title: string
  feature: string
  description: string
  href: string
  host: string
  tint: string
  badgeStyle: string
}

export const liveDemos: LiveDemo[] = [
  {
    id: 'rag',
    title: 'RAG',
    feature: 'Document Processing',
    description: 'Upload documents and query PDFs with cited answers.',
    href: 'https://ragdemozen.vercel.app/',
    host: 'ragdemozen.vercel.app',
    tint: 'from-indigo-50/90 to-slate-50/80',
    badgeStyle: 'border-indigo-200/80 text-indigo-800',
  },
  {
    id: 'appointment-ai',
    title: 'Appointment AI',
    feature: 'Tool Calling',
    description: 'Check slots and book appointments via AI tool calling.',
    href: 'https://apointai.vercel.app/',
    host: 'apointai.vercel.app',
    tint: 'from-rose-50 to-pink-50/70',
    badgeStyle: 'border-rose-200/80 text-rose-800',
  },
]

export const skills = [
  ['Backend & APIs', 'Python, FastAPI, REST APIs, Pydantic v2, SQLAlchemy 2.0, PostgreSQL, Alembic, JWT, bcrypt, Asyncio, OpenAPI / Swagger'],
  ['Generative AI', 'RAG, LangChain, ChromaDB, Ollama, Prompt Engineering, AI Chatbots, Hybrid Search'],
  ['Machine Learning', 'Scikit-learn, Supervised Learning, Multilinear Regression, Logistic Regression, Decision Trees, XGBoost, K-Means, DBSCAN, Feature Engineering'],
  ['Deep Learning', 'PyTorch, Keras, ANN, CNN, Adam, Batch Normalization, Dropout, Data Augmentation'],
  ['Frontend', 'HTML, CSS, JavaScript'],
]

export const faqs = [
  {
    q: 'Who is Zenith Rai?',
    a: 'Zenith Rai is a Software Developer and AI / Machine Learning Engineer based in Kathmandu, Nepal. He specializes in Python backend engineering with FastAPI, Generative AI (RAG pipelines), machine learning, deep learning with PyTorch, and Dockerized microservices.',
  },
  {
    q: 'What are Zenith Rai’s core technical competencies?',
    a: 'Zenith’s core stack includes Python, FastAPI, PostgreSQL, SQLAlchemy 2.0, Alembic, Docker, PyTorch, Keras, LangChain, ChromaDB, Scikit-learn, XGBoost, and RESTful API engineering with robust test coverage.',
  },
  {
    q: 'What projects has Zenith Rai built and deployed?',
    a: 'Key projects include a modular RAG Chatbot Platform with ChromaDB and FastAPI, an E-Commerce REST API with 90%+ test coverage, a Retinal Disease Detector with 96.2% CNN accuracy, a Vehicle Valuation Marketplace with XGBoost, and an autonomous AI Dental Assistant using Gemini tool calling.',
  },
  {
    q: 'What is Zenith Rai’s educational background and experience?',
    a: 'Zenith is pursuing a BSc. in Computer Science & Information Technology (CSIT) at Tribhuvan University, Kathmandu (graduating Dec 2026). He previously served as an AI / GenAI & Backend Intern at Tech 101 Private Limited.',
  },
  {
    q: 'How can I contact or hire Zenith Rai?',
    a: 'Zenith is actively open to software engineering internships and junior developer roles. You can contact him directly at Contact.zenithrai@gmail.com, connect via LinkedIn (linkedin.com/in/zenithrai), or explore his code on GitHub (github.com/ZENITH-RAI).',
  },
]
