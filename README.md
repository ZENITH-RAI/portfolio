# Zenith Rai — Software Developer & AI/ML Engineer Portfolio

[![React](https://img.shields.io/badge/React-19.0.0-blue?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-purple?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.0-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?logo=vercel)](https://vercel.com/)

A modern, high-performance personal developer portfolio for **Zenith Rai** (Software Developer & AI / Machine Learning Engineer based in Kathmandu, Nepal). Featuring an interactive Multimodal Gemini Live voice assistant, RAG-powered chat, project showcases, responsive design, and deep SEO/AEO optimizations.

🌐 **Live Website**: [zenithrai.com.np](https://zenithrai.com.np)

---

## ✨ Highlights & Features

- **🎙️ Realtime Gemini Live Voice Agent**: Bidirectional multimodal voice streaming using WebSockets, Web Audio API, and Gemini Live models (`gemini-3.1-flash-live-preview`), complete with interactive voice visualizers, barge-in interruption, and synthetic acoustic cues.
- **💬 Interactive Portfolio Chatbot**: Intelligent text chat agent grounded on Zenith's projects, resume, skills, and background with fallback handling.
- **⚡ Built with Vite & React 19**: Ultra-fast hot module replacement (HMR) and sub-second production builds.
- **🎨 Tailwind CSS v4**: Modern utility-first styling with sleek dark-accent aesthetics, glowing badges, and fluid layout transitions.
- **💾 Supabase Chat Logging**: Client-side session tracking and query storage for chat interactions.
- **🔍 SEO & GEO Optimized**: Complete JSON-LD Schema graph, Open Graph cards, Twitter metadata, regional geographic tags, and machine-readable `llms.txt` endpoints for AI agents.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Build Tool**: Vite 8 with `@vitejs/plugin-react`
- **AI & Realtime**: Google Gemini API (Multimodal Live & Flash models)
- **Database / Backend**: Supabase (`@supabase/supabase-js`)
- **Audio**: Web Audio API (realtime PCM capture, playback, and synthesis)
- **Deployment**: Vercel

---

## 📂 Project Structure

```text
├── .figma/                 # Figma site configuration metadata
├── public/                 # Static assets (images, resumes, robots.txt, sitemap, llms.txt)
├── src/
│   ├── components/         # OrbVisualizer and UI components
│   ├── services/           # Audio recorder, player, sound effects, and Gemini Live
│   ├── App.tsx             # Main portfolio layout and sections
│   ├── PortfolioChat.tsx   # Interactive chat & voice modal
│   ├── geminiLiveService.ts# Gemini Live WebSocket client
│   ├── geminiService.ts    # Gemini API client & system prompt
│   ├── portfolio.ts        # Structured data (projects, skills, experience, FAQs)
│   ├── supabaseClient.ts   # Supabase client initialization
│   └── main.tsx            # Application entrypoint
├── .env.example            # Template for environment variables
├── .gitignore              # Git ignore rules
├── .vercelignore           # Vercel upload ignore rules
├── vercel.json             # Vercel SPA rewrites & routing configuration
├── vite.config.ts          # Vite build configuration
└── package.json            # Dependencies and scripts
```

---

## 🚀 Getting Started

### 1. Prerequisites

- **Node.js**: v18.0.0 or later (Node 20+ recommended)
- **npm** or **pnpm** or **yarn**

### 2. Installation

Clone the repository and install the dependencies:

```bash
git clone https://github.com/ZENITH-RAI/portfolio.git
cd portfolio
npm install
```

### 3. Environment Variables

Create a local `.env` file in the project root based on `.env.example`:

```bash
cp .env.example .env
```

Populate the following variables:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Google Gemini API Configuration
GEMINI_API_KEY=your-gemini-api-key
VITE_GEMINI_API_KEY=your-gemini-api-key
GEMINI_LIVE_MODEL=models/gemini-3.1-flash-live-preview
VITE_GEMINI_LIVE_MODEL=models/gemini-3.1-flash-live-preview
VITE_GEMINI_MODEL=gemini-3.1-flash-lite
```

### 4. Running the Development Server

```bash
npm run dev
```

Open [http://localhost:8443](http://localhost:8443) (or the port specified in terminal) in your browser.

### 5. Production Build

To test the production build locally:

```bash
npm run build
npm run preview
```

---

## ☁️ Deployment on Vercel

1. Push this repository to GitHub:
   ```bash
   git push origin main
   ```
2. Log in to [Vercel](https://vercel.com/) and click **Add New…** > **Project**.
3. Import your `portfolio` repository.
4. Vercel automatically detects the **Vite** framework preset:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
5. In the **Environment Variables** section, add your environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GEMINI_API_KEY`, etc.).
6. Click **Deploy**.

---

## 📬 Contact & Links

- **Author**: Zenith Rai
- **Email**: [zenithrai000@gmail.com](mailto:zenithrai000@gmail.com)
- **Portfolio**: [zenithrai.com.np](https://zenithrai.com.np)
- **LinkedIn**: [linkedin.com/in/zenithrai](https://www.linkedin.com/in/zenithrai/)
- **GitHub**: [@ZENITH-RAI](https://github.com/ZENITH-RAI)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
