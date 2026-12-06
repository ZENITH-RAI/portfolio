import { education, email, github, internship, linkedIn, liveDemos, projects, resume, skills, type Project } from './portfolio.ts'

type ReplyLink = { label: string; href: string; download?: boolean }

export type Reply = {
  text: string
  links?: ReplyLink[]
  prompts?: string[]
  project?: Project
}

type ProjectTopic = { prompt: string; aliases: RegExp }

const projectTopics: Record<string, ProjectTopic> = {
  FINAL_MVP_RAG: { prompt: 'RAG chatbot', aliases: /\b(rag|retrieval|chatbot platform|langchain|chromadb|hybrid search|pdf search)\b/ },
  ecommerce_backeendprj: { prompt: 'E-commerce API', aliases: /\b(e commerce|ecommerce|store api|backend project|api testing|90 percent)\b/ },
  EYEDISEASEPREDICTION: { prompt: 'Retinal detector', aliases: /\b(retina|retinal|fundus|eye disease|classifier accuracy|96 2)\b/ },
  'final-year-project': { prompt: 'Vehicle valuation', aliases: /\b(vehicle|valuation|marketplace|car price|0 87|final year)\b/ },
  'Dental-clinic-': { prompt: 'Dental assistant', aliases: /\b(dental|clinic|scheduler|scheduling|gemini|appointment|tool calling)\b/ },
}

export const starterPrompts = ['Show me projects', 'Internship experience', 'Technical skills', 'Download résumé']

const contactLinks = [
  { label: 'Official Website', href: 'https://zenithrai.com.np' },
  { label: 'Email Zenith', href: `mailto:${email}` },
  { label: 'LinkedIn', href: linkedIn },
]

const normalize = (value: string) =>
  value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

export function answerQuestion(question: string, previousProject?: Project): Reply {
  const query = normalize(question)
  const asksForDemo = /\b(demo|preview|live link)\b/.test(query)
  const asksForStack = /\b(stack|what tech|tools|technologies|frameworks|libraries|built with)\b/.test(query)
  const asksForCode = /\b(github|repository|repo|source code|code link)\b/.test(query)
  const explicitProject = projects.find((project) =>
    query === normalize(project.repo) || projectTopics[project.repo]?.aliases.test(query),
  )
  const project = explicitProject ?? ((asksForDemo || asksForStack || asksForCode) ? previousProject : undefined)

  if (/\b(resume|cv|curriculum vitae)\b/.test(query)) {
    return {
      text: 'Here’s Zenith’s résumé as a PDF.',
      links: [{ label: 'Download résumé', href: resume, download: true }],
    }
  }

  if (project) {
    const repoLink = { label: 'View repository', href: `${github}/${project.repo}` }
    if (asksForDemo) {
      if (project.liveDemo) {
        return {
          text: `You can try the live demo of ${project.name} right now.`,
          links: [{ label: 'Open live demo', href: project.liveDemo }, repoLink],
          project,
        }
      }
      return {
        text: `A live demo of ${project.name} is available on request. You can email Zenith to ask for a walkthrough.`,
        links: [contactLinks[0], repoLink],
        project,
      }
    }
    if (asksForStack || asksForCode) {
      return {
        text: asksForStack
          ? `${project.name} uses ${project.stack.join(', ')}.`
          : `Here’s the source code for ${project.name}.`,
        links: [repoLink],
        project,
      }
    }
    return {
      text: `${project.name}\n\n${project.pts.join(' ')}`,
      links: [repoLink],
      prompts: ['What’s the stack?', 'Is there a demo?', 'Show me projects'],
      project,
    }
  }

  if (/\b(internship|intern|experience|worked|tech 101|tech101|company|certificate|certification|recommendation|chatinbox|webhook|websocket)\b/.test(query)) {
    return {
      text: `${internship.role} at ${internship.company}, ${internship.dates}. Zenith focused on GenAI and backend engineering—building RAG systems, Gemini tool-calling workflows, real-time Unified ChatInbox integrations with webhooks and WebSockets, and Dockerized FastAPI services.`,
      links: [
        { label: 'Company website', href: internship.website },
        { label: 'Experience section', href: '#experience' },
        ...internship.documents.map((doc) => ({ label: doc.label, href: doc.src })),
      ],
    }
  }

  if (/\b(education|degree|university|graduat\w*|stud\w*|school|bsc|csit)\b/.test(query)) {
    return {
      text: `Zenith is pursuing a ${education.degree} at ${education.school}. Graduation: ${education.graduation.toLowerCase()}.`,
      links: [{ label: 'Education section', href: '#education' }],
    }
  }

  if (asksForDemo || /\b(contact|email|linkedin|reach out|hire|hiring|available|availability|recruit\w*)\b/.test(query)) {
    return {
      text: asksForDemo
        ? 'Live demos are available for RAG (document processing) and Appointment AI (tool calling), and others are available on request.'
        : 'Zenith is open to internships and junior software engineering roles. You can reach him by email or LinkedIn.',
      links: asksForDemo
        ? [
            { label: 'Live Demos section', href: '#live-demos' },
            ...liveDemos.map((demo) => ({ label: `${demo.title} Live Demo`, href: demo.href })),
          ]
        : contactLinks,
    }
  }

  if (/\b(projects?|portfolio|built|work samples|showcase)\b/.test(query)) {
    return {
      text: 'Zenith’s projects cover document search with RAG, an e-commerce REST API, retinal image classification, vehicle price prediction, and a dental scheduling assistant. Pick one for details.',
      prompts: projects.map((item) => projectTopics[item.repo]?.prompt ?? item.name),
      links: [{ label: 'Browse project cards', href: '#projects' }],
    }
  }

  if (asksForCode) return { text: 'You can browse Zenith’s repositories on GitHub.', links: [{ label: 'GitHub profile', href: github }] }

  if (asksForStack || /\b(skills?|fastapi|python|docker|postgresql|backend|apis?|deep learning|machine learning|ai|frontend|javascript|pytorch|keras|genai)\b/.test(query)) {
    const group = /\b(pytorch|keras|deep learning)\b/.test(query) ? skills[3]
      : /\b(machine learning)\b/.test(query) ? skills[2]
      : /\b(genai|generative ai)\b/.test(query) ? skills[1]
      : /\b(frontend|javascript)\b/.test(query) ? skills[4]
      : /\b(python|fastapi|backend|apis?|postgresql)\b/.test(query) ? skills[0]
      : undefined
    return {
      text: group
        ? `${group[0]}: ${group[1]}.`
        : 'Zenith works mainly with Python, FastAPI, PostgreSQL, and Docker for backend development. His AI work includes LangChain and ChromaDB for RAG, and PyTorch, Keras, and scikit-learn for ML.',
      links: [{ label: 'See all skills', href: '#skills' }],
    }
  }

  if (/^(hi|hey|hello|good morning|good afternoon)\b/.test(query) || /\b(who is zenith|about zenith|about you|location|based|kathmandu|website|site|link|portfolio link)\b/.test(query)) {
    return {
      text: 'Zenith Rai is a software developer and AI / Machine Learning engineer based in Kathmandu, Nepal. You can visit his official website at https://zenithrai.com.np or explore his projects, internship, skills, or résumé.',
      links: [{ label: 'Official Website', href: 'https://zenithrai.com.np' }, { label: 'LinkedIn', href: linkedIn }, { label: 'GitHub', href: github }],
    }
  }

  return {
    text: 'I can only answer questions about Zenith’s portfolio. Try asking about a specific project, his internship, or his skills. For anything else, you can email him directly.',
    links: [contactLinks[0]],
  }
}
