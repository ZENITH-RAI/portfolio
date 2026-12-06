import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Award, FileText, Wrench } from 'lucide-react'
import { DocumentPreviewModal } from './components/DocumentPreviewModal'
import { PortfolioChat } from './PortfolioChat'
import {
  education,
  email,
  faqs,
  github,
  internship,
  linkedIn,
  liveDemos,
  projects,
  resume,
  skills,
  type InternshipDocument,
} from './portfolio'

function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { threshold: 0.12 })
    ref.current && io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${on ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'} ${className}`}>
      {children}
    </div>
  )
}

const EXTS = ['png', 'jpg', 'jpeg', 'webp']
// Tries direct src or <base>.png, .jpg, .jpeg, .webp in order; renders fallback if none exist.
function Img({ src, base, alt, className = '', fallback }: { src?: string; base?: string; alt: string; className?: string; fallback: ReactNode }) {
  const candidates = src
    ? (base ? [src, ...EXTS.map((ext) => `${base}.${ext}`)] : [src])
    : (base ? EXTS.map((ext) => `${base}.${ext}`) : [])
  const [i, setI] = useState(0)
  if (i >= candidates.length) return <>{fallback}</>
  return <img src={candidates[i]} alt={alt} onError={() => setI(i + 1)} className={className} />
}

function Heading({ n, children, action }: { n?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Reveal className="mb-10 flex items-baseline gap-4">
      {n && <span className="font-mono text-sm text-indigo-500">{n}</span>}
      <h2 className="text-3xl font-semibold tracking-tight text-slate-900">{children}</h2>
      <span className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
      {action}
    </Reveal>
  )
}

export default function App() {
  const [chatOpen, setChatOpen] = useState(false)
  const chatTrigger = useRef<HTMLButtonElement>(null)
  const [activeDoc, setActiveDoc] = useState<InternshipDocument | null>(null)
  const docTrigger = useRef<HTMLAnchorElement>(null)
  const nav = [
    { label: 'About', href: '#about' },
    { label: 'Live Demos', href: '#live-demos' },
    { label: 'Experience', href: '#experience' },
    { label: 'Projects', href: '#projects' },
    { label: 'Skills', href: '#skills' },
    { label: 'Education', href: '#education' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Contact', href: '#contact' },
  ]

  function openChat(trigger: HTMLButtonElement) {
    chatTrigger.current = trigger
    setChatOpen(true)
  }

  function closeChat() {
    setChatOpen(false)
    requestAnimationFrame(() => chatTrigger.current?.focus({ preventScroll: true }))
  }

  function openDocPreview(doc: InternshipDocument, trigger: HTMLAnchorElement) {
    docTrigger.current = trigger
    setActiveDoc(doc)
  }

  function closeDocPreview() {
    setActiveDoc(null)
    requestAnimationFrame(() => docTrigger.current?.focus({ preventScroll: true }))
  }

  return (
    <div className="relative isolate min-h-screen bg-[#fafaf7] text-slate-700 antialiased selection:bg-indigo-200">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav className="flex items-center gap-1 rounded-full border border-white/80 bg-white/70 px-3 py-2 shadow-lg shadow-slate-200/60 backdrop-blur-xl">
          <a href="#about" className="flex shrink-0 items-center gap-2 pl-1 pr-2">
            <img src="/image/zenith/image.jpg" alt="Zenith Rai" className="size-7 rounded-full object-cover ring-2 ring-indigo-500/20" />
            <span className="hidden font-semibold text-slate-900 sm:block">ZR</span>
          </a>
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="hidden whitespace-nowrap rounded-full px-2 py-1.5 text-sm transition hover:bg-indigo-50 hover:text-indigo-600 md:block lg:px-3">{item.label}</a>
          ))}
          <a href="#contact" className="shrink-0 whitespace-nowrap rounded-full bg-slate-900 px-4 py-1.5 text-sm text-white transition hover:bg-indigo-600">Hire me</a>
        </nav>
      </header>

      <section id="about" className="border-b border-indigo-100/70 bg-gradient-to-b from-indigo-50/70 to-[#fafaf7] px-6 pt-32 pb-16 text-center sm:pb-20">
        <div className="mx-auto max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-1.5 text-sm">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-emerald-500" />
            Open to internships & junior roles
          </p>
          <h1 className="mt-6 text-6xl font-bold leading-[0.95] tracking-tight text-slate-900 sm:text-8xl">
            Zenith <span className="text-indigo-600">Rai</span>
          </h1>
          <p className="mt-5 font-mono text-base text-slate-600 sm:text-lg">Software Developer · Backend · GenAI</p>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed">
            I build backend systems and AI applications: RAG chatbots, ML inference APIs and clean, tested REST services with FastAPI, PostgreSQL and Docker.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#projects" className="rounded-full bg-slate-900 px-6 py-3 text-white transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">View projects</a>
            <a href="#live-demos"
              className="rounded-full border border-indigo-200 bg-white px-6 py-3 font-medium text-indigo-800 transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
              Live demos
            </a>
          </div>
          <div className="mt-5 flex justify-center gap-5 text-sm text-slate-600">
            <a href={github} target="_blank" rel="noreferrer" className="underline decoration-slate-300 underline-offset-4 hover:text-indigo-700">GitHub</a>
            <a href={linkedIn} target="_blank" rel="noreferrer" className="underline decoration-slate-300 underline-offset-4 hover:text-indigo-700">LinkedIn</a>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-28 px-6 py-16 sm:py-24">
        <section id="live-demos" className="scroll-mt-24">
          <Heading>Live Demos</Heading>
          <div className="grid gap-6 md:grid-cols-2">
            {liveDemos.map((demo, i) => {
              const Icon = demo.id === 'rag' ? FileText : Wrench
              return (
                <Reveal key={demo.id} delay={i * 100}>
                  <a
                    href={demo.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    <div className={`flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-br ${demo.tint} px-6 py-4`}>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-xs font-medium ${demo.badgeStyle}`}>
                        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{demo.feature}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-emerald-800">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
                        Live
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                            {demo.title}
                          </h3>
                          <ArrowUpRight
                            className="size-5 shrink-0 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-700"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {demo.description}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
                        <span className="truncate font-mono text-slate-600">{demo.host}</span>
                        <span className="shrink-0 font-medium text-indigo-700 group-hover:text-indigo-800">
                          Open live app
                        </span>
                      </div>
                    </div>
                  </a>
                </Reveal>
              )
            })}
          </div>
          <Reveal className="mt-12 max-w-3xl text-lg leading-relaxed">
            Developer with project-based experience across machine learning, deep learning, generative AI and backend engineering. Hands-on with FastAPI, PostgreSQL, Docker and REST API development, plus RAG systems and ML inference apps. Seeking an internship or junior software engineering role to contribute to real-world projects and keep growing in backend and AI engineering.
          </Reveal>
        </section>

        <section>
          <div className="grid items-center gap-10 md:grid-cols-[280px_1fr]">
            <Reveal>
              <div className="relative mx-auto w-64 md:w-full">
                <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-3xl bg-gradient-to-br from-indigo-200 to-rose-200" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-white bg-slate-100 shadow-xl">
                  <Img src="/image/zenith/image.jpg" base="/image/zenith/profile" alt="Zenith Rai" className="h-full w-full object-cover"
                    fallback={<div className="flex h-full items-center justify-center bg-gradient-to-br from-indigo-100 to-rose-100 text-6xl font-bold text-indigo-400">ZR</div>} />
                </div>
              </div>
            </Reveal>
            <Reveal delay={150}>
              <p className="font-mono text-sm text-indigo-500">About me</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Hi, I’m Zenith, a backend and AI developer from Kathmandu.</h2>
              <p className="mt-4 text-lg leading-relaxed">I like turning messy problems into clean APIs and useful AI features. Most of my time goes into FastAPI services, PostgreSQL schemas and RAG pipelines, and I care about tests, migrations and shipping things that actually run in Docker.</p>
              <p className="mt-3 leading-relaxed text-slate-500">I’m finishing my CSIT degree at Tribhuvan University and looking for an internship or junior role where I can learn from a team and contribute to real products.</p>
            </Reveal>
          </div>
        </section>

        <section id="experience" className="scroll-mt-24">
          <Heading n="01">Experience</Heading>
          <Reveal>
            <div className="relative border-l-2 border-indigo-200 pl-8">
              <span className="absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-4 border-white bg-indigo-500 shadow" />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-semibold text-slate-900">{internship.role}</h3>
                <span className="font-mono text-sm text-slate-500">{internship.dates}</span>
              </div>
              <a href={internship.website} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-medium text-indigo-600 underline decoration-indigo-300 underline-offset-4 hover:decoration-current">
                {internship.company}
              </a>
              <ul className="mt-4 space-y-3 leading-relaxed">
                {internship.highlights.map((t) => (
                  <li key={t} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />{t}</li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                {internship.documents.map((doc) => {
                  const Icon = doc.id === 'certificate' ? Award : FileText
                  return (
                    <a
                      key={doc.id}
                      href={doc.src}
                      target="_blank"
                      rel="noreferrer"
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
                          return
                        }
                        event.preventDefault()
                        openDocPreview(doc, event.currentTarget)
                      }}
                      className="group inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-indigo-800 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                      <Icon className="size-4 text-indigo-600" aria-hidden="true" />
                      <span>{doc.label}</span>
                      <span aria-hidden="true" className="text-indigo-400 transition group-hover:translate-x-0.5">↗</span>
                    </a>
                  )
                })}
              </div>
            </div>
          </Reveal>
        </section>

        <section id="projects" className="scroll-mt-24">
          <Heading n="02" action={
            <a href={resume} download className="group inline-flex items-center gap-2 self-center rounded-full bg-slate-900 px-5 py-2 text-sm text-white transition hover:-translate-y-0.5 hover:bg-indigo-600">
              Download resume <span className="transition group-hover:translate-y-0.5">↓</span>
            </a>
          }>Projects</Heading>
          <div className="grid gap-6 md:grid-cols-2">
            {projects.map((p, i) => (
              <Reveal key={p.name} delay={(i % 2) * 120} className={i === 0 ? 'md:col-span-2' : ''}>
                <a href={`${github}/${p.repo}`} target="_blank" rel="noreferrer"
                  className={`group block h-full overflow-hidden rounded-3xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-100`}>
                  <div className={`bg-gradient-to-br ${p.tint} px-7 py-5`}>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/80 px-3 py-1 font-mono text-xs text-slate-700">{p.tag}</span>
                      <span className="text-xl transition group-hover:translate-x-1 group-hover:-translate-y-1">↗</span>
                    </div>
                    <h3 className="mt-4 text-xl font-semibold text-slate-900">{p.name}</h3>
                    <p className="font-mono text-xs text-slate-500">ZENITH-RAI/{p.repo}</p>
                  </div>
                  <div className={`overflow-hidden bg-gradient-to-br ${p.tint} ${i === 0 ? 'aspect-[21/9]' : 'aspect-[16/9]'}`}>
                    <Img base={`/image/${p.repo}/images/1`} alt={`${p.name} screenshot`}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      fallback={<div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">image/{p.repo}/images/1.png</div>} />
                  </div>
                  <div className="p-7">
                    <ul className="space-y-2 text-sm leading-relaxed">
                      {p.pts.map((t) => <li key={t}>{t}</li>)}
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {p.stack.map((s) => <span key={s} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600 transition group-hover:bg-indigo-50 group-hover:text-indigo-700">{s}</span>)}
                    </div>
                    <p className="mt-5 text-xs text-slate-500">
                      {p.liveDemo ? 'Live demo available in Live Demos' : 'Live demo available on request'}
                    </p>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="skills" className="scroll-mt-24">
          <Heading n="03">Skills</Heading>
          <div className="space-y-4">
            {skills.map(([k, v], i) => (
              <Reveal key={k} delay={i * 80}>
                <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-[200px_1fr]">
                  <h3 className="font-semibold text-slate-900">{k}</h3>
                  <div className="flex flex-wrap gap-2">
                    {v.split(', ').map((s) => <span key={s} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50">{s}</span>)}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="education" className="scroll-mt-24">
          <Heading n="04">Education</Heading>
          <Reveal>
            <div className="rounded-3xl border border-slate-200 bg-white p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-semibold text-slate-900">{education.degree}</h3>
                <span className="font-mono text-sm text-slate-500">{education.graduation}</span>
              </div>
              <p className="mt-1 text-indigo-600">{education.school}</p>
              <p className="mt-4 text-sm leading-relaxed text-slate-500">Coursework: Data Structures & Algorithms, Design & Analysis of Algorithms, OOP, Database Management Systems, Advanced Database, Data Warehousing & Data Mining, Artificial Intelligence, Web Technology, Software Engineering, Operating Systems, Computer Networks, Cloud Computing, Network Security.</p>
            </div>
          </Reveal>
        </section>

        <section id="faq" className="scroll-mt-24">
          <Heading n="05">FAQ</Heading>
          <div className="space-y-4">
            {faqs.map((f, i) => (
              <Reveal key={f.q} delay={i * 70}>
                <details className="group rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-50/50 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600">
                    <span className="text-lg">{f.q}</span>
                    <span className="text-2xl font-light text-indigo-500 transition-transform duration-300 group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-4 border-t border-slate-100 pt-4 text-base leading-relaxed text-slate-600">
                    {f.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="contact" className="scroll-mt-24">
          <Reveal>
            <div className="rounded-[2rem] bg-slate-900 p-10 text-center text-slate-300 sm:p-16">
              <h2 className="text-4xl font-bold text-white sm:text-5xl">Let’s build something.</h2>
              <p className="mt-3">Kathmandu, Nepal · +977 970-454-1759</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <a href={`mailto:${email}`} className="rounded-full bg-white px-6 py-3 text-slate-900 transition hover:-translate-y-0.5 hover:bg-indigo-100">{email}</a>
                <a href="https://zenithrai.com.np" target="_blank" rel="noreferrer" className="rounded-full border border-slate-600 px-6 py-3 transition hover:-translate-y-0.5 hover:border-white">zenithrai.com.np</a>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <footer className="px-6 pb-20 text-center text-sm text-slate-500">© Zenith Rai</footer>
      <PortfolioChat open={chatOpen} onOpen={openChat} onClose={closeChat} />
      <DocumentPreviewModal
        documents={internship.documents}
        activeDoc={activeDoc}
        onSelectDoc={setActiveDoc}
        onClose={closeDocPreview}
      />
    </div>
  )
}
