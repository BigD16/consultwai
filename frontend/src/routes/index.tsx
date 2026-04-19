import { Link } from "@tanstack/react-router"
import { createFileRoute } from "@tanstack/react-router"
import {
  ArrowRight,
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  FileText,
  FolderKanban,
  MessageSquareText,
  Mic,
  Send,
  Sparkles,
  Users,
  WandSparkles,
} from "lucide-react"
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion"
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react"

import { Logo } from "@/components/Common/Logo"
import { useLandingMotion } from "@/hooks/useLandingMotion"
import { useIsMobile } from "@/hooks/useMobile"
import "./landing.css"

type NavItem = {
  id: string
  label: string
}

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
}

type InteractivePanelProps = {
  children: ReactNode
  className?: string
  intensity?: number
}

type MotionSectionProps = {
  children: ReactNode
  className: string
  id?: string
  depth?: number
}

type PointerZoomImageProps = {
  src: string
  alt: string
  frameClassName?: string
  imageClassName?: string
  zoomScale?: number
}

const navItems: NavItem[] = [
  { id: "home", label: "Home" },
  { id: "product", label: "Product" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How It Works" },
  { id: "why", label: "Why ConsultWAi" },
  { id: "contact", label: "Contact / Get Started" },
]

const stats = [
  { value: "3.2x", label: "faster proposal turnaround" },
  { value: "11 hrs", label: "less admin drag per consultant each week" },
  { value: "94%", label: "of client context retained across the workflow" },
  { value: "1 workspace", label: "from intake to follow-up" },
]

const overviewCards = [
  {
    eyebrow: "Capture",
    title: "Turn raw conversations into structured consulting work",
    copy:
      "ConsultWAi pulls scattered notes, voice input, tasks, and client details into a single operating layer designed for real engagements.",
  },
  {
    eyebrow: "Coordinate",
    title: "Run every engagement with AI-native workflow support",
    copy:
      "Move from discovery to planning to deliverable creation without losing context or rebuilding the same project history by hand.",
  },
  {
    eyebrow: "Deliver",
    title: "Ship cleaner proposals with less formatting and follow-up friction",
    copy:
      "Generate polished proposal drafts, keep them linked to the right client, and stay ready for the next conversation immediately.",
  },
]

const features = [
  {
    icon: <CalendarDays />,
    title: "Calendar + to-do system",
    description:
      "Keep meetings, deadlines, and follow-up work aligned so active consulting engagements never drift.",
  },
  {
    icon: <FolderKanban />,
    title: "Project planning tools",
    description:
      "Translate client discovery into structured project plans with clearer next steps and fewer manual handoffs.",
  },
  {
    icon: <FileText />,
    title: "Final proposal builder",
    description:
      "Generate polished client-ready proposals from the same workflow used to capture discovery and planning inputs.",
  },
  {
    icon: <Users />,
    title: "Client list with stored proposals",
    description:
      "Keep a CRM-style client record where proposals stay attached to the right account and engagement history.",
  },
  {
    icon: <Send />,
    title: "Client outreach in one interface",
    description:
      "Reach out to clients directly from the workspace instead of bouncing across disconnected tools and notes.",
  },
  {
    icon: <Mic />,
    title: "Voice detection and voice input",
    description:
      "Capture information by speaking naturally, reduce typing time, and preserve detail while the conversation is still live.",
  },
  {
    icon: <Bot />,
    title: "AI-assisted organization and generation",
    description:
      "Let the system structure work, suggest follow-up actions, and generate proposals without losing consulting judgment.",
  },
]

const steps = [
  {
    number: "01",
    title: "Capture information quickly",
    description:
      "Start with notes, voice input, or live discovery and turn messy conversations into usable client context.",
  },
  {
    number: "02",
    title: "Organize work automatically",
    description:
      "ConsultWAi keeps meetings, tasks, client records, and project planning connected inside one workflow.",
  },
  {
    number: "03",
    title: "Plan projects and generate proposals",
    description:
      "Move from discovery to structured planning to polished client-ready deliverables without rebuilding the same brief.",
  },
  {
    number: "04",
    title: "Manage clients and follow up",
    description:
      "Keep every client file active, retrieve proposal history instantly, and close the loop from one interface.",
  },
]

const benefits = [
  "Less manual busywork",
  "Faster consulting workflows",
  "Cleaner client management",
  "Better organization across engagements",
  "More polished deliverables",
  "More time spent advising instead of formatting, typing, and chasing context",
]

const demoShots = [
  {
    src: "/landing/dashboard-consulting.png",
    alt: "ConsultWAi consulting workspace showing voice intake, planning stages, and assistant panel.",
    label: "Consulting Workspace",
    caption: "Voice intake, structured planning, and an assistant layer in one view.",
  },
  {
    src: "/landing/dashboard-clients.png",
    alt: "ConsultWAi client workspace showing client records and saved proposal summaries.",
    label: "Client Workspace",
    caption: "Keep clients, proposals, and token policy linked in one operating surface.",
  },
  {
    src: "/landing/dashboard-proposals.png",
    alt: "ConsultWAi proposal pipeline showing saved proposal versions and proposal actions.",
    label: "Proposal Pipeline",
    caption: "Version history, sharing, and conversion all managed in one proposal workflow.",
  },
  {
    src: "/landing/dashboard-portal.png",
    alt: "ConsultWAi client portal view with shared files, project updates, open items, and messages.",
    label: "Client Portal",
    caption: "Client-facing collaboration without leaving the platform.",
  },
]

const heroContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.12,
    },
  },
}

const heroItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 36,
    filter: "blur(10px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
    },
  },
}

export const Route = createFileRoute("/")({
  component: LandingPage,
  head: () => ({
    meta: [
      {
        title: "ConsultWAi",
      },
    ],
  }),
})

function Reveal({ children, className, delay = 0, distance = 34 }: RevealProps) {
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile

  return (
    <motion.div
      className={`landing-reveal${className ? ` ${className}` : ""}`}
      initial={allowMotion ? { opacity: 0, y: distance, filter: "blur(8px)" } : false}
      whileInView={allowMotion ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
      viewport={{ once: true, amount: 0.22 }}
      transition={{
        duration: allowMotion ? 0.92 : 0,
        delay: allowMotion ? delay / 1000 : 0,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  )
}

function MotionSection({ children, className, id, depth = 42 }: MotionSectionProps) {
  const ref = useRef<HTMLElement | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "end 10%"],
  })
  const y = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    allowMotion ? [depth, 0, -depth * 0.24] : [0, 0, 0],
  )
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.18, 0.82, 1],
    allowMotion ? [0.72, 1, 1, 0.92] : [1, 1, 1, 1],
  )

  return (
    <motion.section
      ref={ref}
      id={id}
      className={className}
      style={allowMotion ? { y, opacity } : undefined}
    >
      {children}
    </motion.section>
  )
}

function InteractivePanel({ children, className, intensity = 1 }: InteractivePanelProps) {
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile
  const [style, setStyle] = useState<CSSProperties>({
    transform: "perspective(1600px) rotateX(0deg) rotateY(0deg) translateY(0px)",
  })

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!allowMotion) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const rotateY = ((x / rect.width) - 0.5) * 10 * intensity
    const rotateX = (0.5 - (y / rect.height)) * 10 * intensity

    setStyle({
      transform: `perspective(1600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px) scale(1.004)`,
      "--pointer-x": `${(x / rect.width) * 100}%`,
      "--pointer-y": `${(y / rect.height) * 100}%`,
    } as CSSProperties)
  }

  const reset = () => {
    setStyle({
      transform: "perspective(1600px) rotateX(0deg) rotateY(0deg) translateY(0px)",
      "--pointer-x": "50%",
      "--pointer-y": "50%",
    } as CSSProperties)
  }

  return (
    <motion.div
      className={`landing-interactive${className ? ` ${className}` : ""}`}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      style={style}
      whileHover={allowMotion ? { transition: { duration: 0.18, ease: "easeOut" } } : undefined}
    >
      {children}
    </motion.div>
  )
}

function PointerZoomImage({
  src,
  alt,
  frameClassName,
  imageClassName,
  zoomScale = 1.3,
}: PointerZoomImageProps) {
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile
  const frameRef = useRef<HTMLDivElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const targetRef = useRef({ x: 0.5, y: 0.5, hover: 0 })
  const currentRef = useRef({ x: 0.5, y: 0.5, hover: 0 })

  const updateImageTransform = () => {
    rafRef.current = null

    const frame = frameRef.current
    const image = imageRef.current

    if (!frame || !image) return

    const target = targetRef.current
    const current = currentRef.current

    current.x += (target.x - current.x) * 0.16
    current.y += (target.y - current.y) * 0.16
    current.hover += (target.hover - current.hover) * 0.14

    const frameWidth = frame.clientWidth
    const frameHeight = frame.clientHeight
    const scale = 1 + (zoomScale - 1) * current.hover
    const maxOffsetX = frameWidth * (scale - 1) * 0.42
    const maxOffsetY = frameHeight * (scale - 1) * 0.38
    const offsetX = (0.5 - current.x) * 2 * maxOffsetX
    const offsetY = (0.5 - current.y) * 2 * maxOffsetY

    frame.style.setProperty("--zoom-pointer-x", `${current.x * 100}%`)
    frame.style.setProperty("--zoom-pointer-y", `${current.y * 100}%`)
    frame.style.setProperty("--zoom-hover", current.hover.toFixed(3))
    image.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`

    const isSettled =
      Math.abs(target.x - current.x) < 0.001 &&
      Math.abs(target.y - current.y) < 0.001 &&
      Math.abs(target.hover - current.hover) < 0.001

    if (!isSettled) {
      rafRef.current = requestAnimationFrame(updateImageTransform)
    }
  }

  const queueAnimation = () => {
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(updateImageTransform)
  }

  useEffect(() => {
    const frame = frameRef.current
    const image = imageRef.current

    if (!frame || !image) return

    if (!allowMotion) {
      frame.style.setProperty("--zoom-pointer-x", "50%")
      frame.style.setProperty("--zoom-pointer-y", "50%")
      frame.style.setProperty("--zoom-hover", "0")
      image.style.transform = "translate3d(0px, 0px, 0) scale(1)"
      return
    }

    queueAnimation()

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [allowMotion, zoomScale])

  const handlePointerMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!allowMotion) return

    const rect = event.currentTarget.getBoundingClientRect()
    targetRef.current = {
      x: Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1),
      y: Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1),
      hover: 1,
    }
    queueAnimation()
  }

  const handlePointerLeave = () => {
    targetRef.current = { x: 0.5, y: 0.5, hover: 0 }
    queueAnimation()
  }

  return (
    <div
      ref={frameRef}
      className={frameClassName}
      onMouseEnter={handlePointerMove}
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
    >
      <img ref={imageRef} src={src} alt={alt} className={imageClassName} loading="eager" />
    </div>
  )
}

function LandingPage() {
  const { allowMotion, heroCopyY, heroVisualY, orbOneY, orbTwoY, gridY, gridOpacity, navBackground, navBorder, navShadow } =
    useLandingMotion()
  const prefersReducedMotion = useReducedMotion()
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false })

  const heroPointer = useMemo(() => {
    if (!allowMotion || typeof window === "undefined" || !pointer.active) {
      return { x: 0, y: 0 }
    }
    return {
      x: (pointer.x / window.innerWidth - 0.5) * 26,
      y: (pointer.y / window.innerHeight - 0.5) * 18,
    }
  }, [allowMotion, pointer.active, pointer.x, pointer.y])

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const heroCopyStyle = allowMotion
    ? {
        y: heroCopyY,
        x: heroPointer.x * 0.5,
      }
    : undefined

  const heroVisualStyle = allowMotion
    ? {
        y: heroVisualY,
        x: heroPointer.x * -0.7,
      }
    : undefined

  const heroPanelStyle = allowMotion
    ? ({
        transform: `translate3d(${heroPointer.x * 0.24}px, ${heroPointer.y * 0.3}px, 0)`,
      } satisfies CSSProperties)
    : undefined

  return (
    <div
      className="landing-page"
      style={
        {
          "--cursor-x": `${pointer.x}px`,
          "--cursor-y": `${pointer.y}px`,
          "--cursor-opacity": pointer.active ? 1 : 0,
        } as CSSProperties
      }
      onPointerMove={
        allowMotion
          ? (event) => setPointer({ x: event.clientX, y: event.clientY, active: true })
          : undefined
      }
      onPointerLeave={() => setPointer((prev) => ({ ...prev, active: false }))}
    >
      <div className="landing-page__backdrop" aria-hidden>
        <motion.div className="landing-page__orb landing-page__orb--one" style={allowMotion ? { y: orbOneY } : undefined} />
        <motion.div className="landing-page__orb landing-page__orb--two" style={allowMotion ? { y: orbTwoY } : undefined} />
        <motion.div className="landing-page__grid" style={allowMotion ? { y: gridY, opacity: gridOpacity } : undefined} />
        {!prefersReducedMotion && <div className="landing-page__cursor-glow" />}
      </div>

      <header className="landing-nav">
        <motion.div
          className="landing-nav__inner"
          style={allowMotion ? { backgroundColor: navBackground, borderColor: navBorder, boxShadow: navShadow } : undefined}
        >
          <button type="button" className="landing-nav__brand" onClick={() => scrollToSection("home")}>
            <Logo asLink={false} />
          </button>

          <nav className="landing-nav__links" aria-label="Landing navigation">
            {navItems.map((item) => (
              <button key={item.id} type="button" onClick={() => scrollToSection(item.id)}>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="landing-nav__actions">
            <Link to="/login" className="landing-nav__link">
              Log in
            </Link>
            <Link to="/login" className="landing-button landing-button--primary">
              Get started
            </Link>
          </div>
        </motion.div>
      </header>

      <main className="landing-shell">
        <MotionSection id="home" className="landing-section landing-hero" depth={56}>
          <motion.div
            className="landing-hero__copy"
            variants={heroContainerVariants}
            initial={allowMotion ? "hidden" : false}
            animate={allowMotion ? "visible" : undefined}
            style={heroCopyStyle}
          >
            <motion.span className="landing-pill" variants={heroItemVariants}>
              <Sparkles />
              Founder-led AI consulting platform
            </motion.span>
            <div className="landing-hero__headline-wrap">
              <motion.h1 variants={heroItemVariants}>
                AI-Powered Consulting, Built for Real Work
              </motion.h1>
            </div>
            <motion.p variants={heroItemVariants}>
              Plan projects, manage clients, and generate professional proposals-all with an AI assistant that actually understands your workflow.
            </motion.p>
            <motion.div className="landing-hero__actions" variants={heroItemVariants}>
              <Link to="/login" className="landing-button landing-button--primary landing-button--lg">
                Get Started
                <ArrowRight />
              </Link>
              <button
                type="button"
                className="landing-button landing-button--secondary landing-button--lg"
                onClick={() => scrollToSection("product")}
              >
                View Demo
              </button>
            </motion.div>
            <motion.div className="landing-hero__trustline" variants={heroItemVariants}>
              <span>Built by consultants, for consultants</span>
            </motion.div>
            <motion.div className="landing-hero__microproof" variants={heroItemVariants}>
              <span>
                <CheckCircle2 />
                Founder-led consulting workflow design
              </span>
              <span>
                <CheckCircle2 />
                Human, credible, AI-native positioning
              </span>
              <span>
                <CheckCircle2 />
                Premium operating system for consultants
              </span>
            </motion.div>
            <motion.button
              type="button"
              className="landing-scroll-cue"
              onClick={() => scrollToSection("product")}
              initial={allowMotion ? { opacity: 0, y: 18 } : false}
              animate={allowMotion ? { opacity: 1, y: 0 } : undefined}
              transition={allowMotion ? { duration: 0.9, delay: 0.9, ease: [0.22, 1, 0.36, 1] } : undefined}
            >
              <span>Scroll to explore</span>
              <ChevronDown />
            </motion.button>
          </motion.div>

          <motion.div
            className="landing-hero__visual"
            initial={allowMotion ? { opacity: 0, y: 42, scale: 0.965, rotateX: -6 } : false}
            animate={allowMotion ? { opacity: 1, y: 0, scale: 1, rotateX: 0 } : undefined}
            transition={allowMotion ? { duration: 1.05, delay: 0.22, ease: [0.22, 1, 0.36, 1] } : undefined}
            style={heroVisualStyle}
          >
            <InteractivePanel className="hero-portrait-shell" intensity={0.72}>
              <div className="hero-portrait" style={heroPanelStyle}>
                <div className="hero-portrait__media-wrap">
                  <PointerZoomImage
                    src="/landing/dashboard-hero.png"
                    alt="ConsultWAi dashboard showing schedule, tasks, and meeting intelligence."
                    frameClassName="hero-portrait__zoom-frame"
                    imageClassName="hero-portrait__image"
                    zoomScale={1.3}
                  />
                  <div className="hero-portrait__overlay" />
                </div>

                <div className="hero-portrait__card hero-portrait__card--top">
                  <div className="hero-portrait__eyebrow">ConsultWAi</div>
                  <strong>Live product view</strong>
                  <span>Real workflow surfaces for consultants, proposals, and client delivery.</span>
                </div>
              </div>
            </InteractivePanel>
          </motion.div>
        </MotionSection>

        <MotionSection className="landing-section" depth={24}>
          <Reveal className="value-strip" distance={24}>
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                className="value-strip__item"
                initial={allowMotion ? { opacity: 0, y: 28, scale: 0.98 } : false}
                whileInView={allowMotion ? { opacity: 1, y: 0, scale: 1 } : undefined}
                viewport={{ once: true, amount: 0.25 }}
                transition={
                  allowMotion
                    ? {
                        duration: 0.72,
                        delay: 0.12 + index * 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }
                    : undefined
                }
              >
                <InteractivePanel intensity={0.75}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </InteractivePanel>
              </motion.div>
            ))}
          </Reveal>
        </MotionSection>

        <MotionSection id="product" className="landing-section" depth={34}>
          <Reveal className="section-intro" distance={24}>
            <span className="section-intro__eyebrow">Product Demo</span>
            <h2>ConsultWAi is the operating system for modern consulting workflows.</h2>
            <p>
              It gives consultants one AI-powered platform for managing discovery, planning, proposals, clients, and follow-up from the first conversation through the final deliverable.
            </p>
          </Reveal>

          <div className="overview-grid">
            {overviewCards.map((card, index) => (
              <Reveal key={card.title} delay={index * 90} distance={28}>
                <InteractivePanel className="overview-card" intensity={0.9}>
                  <span className="overview-card__eyebrow">{card.eyebrow}</span>
                  <h3>{card.title}</h3>
                  <p>{card.copy}</p>
                </InteractivePanel>
              </Reveal>
            ))}
          </div>

          <div className="demo-grid">
            {demoShots.map((shot, index) => (
              <Reveal key={shot.label} delay={index * 70} distance={24}>
                <InteractivePanel className="demo-shot" intensity={0.82}>
                  <div className="demo-shot__media">
                    <PointerZoomImage
                      src={shot.src}
                      alt={shot.alt}
                      frameClassName="demo-shot__zoom-frame"
                      imageClassName="demo-shot__image"
                      zoomScale={1.26}
                    />
                  </div>
                  <div className="demo-shot__meta">
                    <span className="demo-shot__label">{shot.label}</span>
                    <p>{shot.caption}</p>
                  </div>
                </InteractivePanel>
              </Reveal>
            ))}
          </div>
        </MotionSection>

        <MotionSection id="features" className="landing-section" depth={32}>
          <Reveal className="section-intro" distance={24}>
            <span className="section-intro__eyebrow">Features</span>
            <h2>Everything needed to run smarter consulting engagements, without the busywork tax.</h2>
          </Reveal>

          <div className="feature-grid">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={index * 70} distance={26}>
                <InteractivePanel className="feature-card" intensity={1}>
                  <div className="feature-card__icon">{feature.icon}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </InteractivePanel>
              </Reveal>
            ))}
          </div>
        </MotionSection>

        <MotionSection id="how-it-works" className="landing-section" depth={30}>
          <Reveal className="section-intro" distance={24}>
            <span className="section-intro__eyebrow">How It Works</span>
            <h2>A tighter loop from client intake to follow-up.</h2>
          </Reveal>

          <div className="workflow-grid">
            {steps.map((step, index) => (
              <Reveal key={step.number} delay={index * 80} distance={28}>
                <InteractivePanel className="workflow-card" intensity={0.95}>
                  <span className="workflow-card__number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </InteractivePanel>
              </Reveal>
            ))}
          </div>
        </MotionSection>

        <MotionSection className="landing-section" depth={34}>
          <Reveal className="voice-spotlight" distance={30}>
            <div className="voice-spotlight__copy">
              <span className="section-intro__eyebrow">Voice Input / AI Advantage</span>
              <h2>Stop wasting consulting time on typing.</h2>
              <p>
                Speak naturally during intake and let ConsultWAi capture, structure, and organize the signal for you. Voice detection turns real conversations into usable workflow data without the usual note-taking drag.
              </p>
              <div className="voice-spotlight__list">
                <span>
                  <Mic />
                  Faster information capture
                </span>
                <span>
                  <MessageSquareText />
                  Better retention of client context
                </span>
                <span>
                  <WandSparkles />
                  Cleaner AI-generated planning and proposals
                </span>
              </div>
            </div>

            <div className="voice-spotlight__visual">
              <InteractivePanel className="voice-console" intensity={1.05}>
                <div className="voice-console__top">
                  <span>Live voice workspace</span>
                  <div className="voice-console__status">Listening</div>
                </div>
                <div className="voice-console__pulse">
                  <div className="voice-console__ring" />
                  <div className="voice-console__ring voice-console__ring--two" />
                  <div className="voice-console__center">
                    <Mic />
                  </div>
                </div>
                <div className="voice-console__notes">
                  <div>
                    <strong>Captured instantly</strong>
                    <span>Client pain points, timelines, and follow-up actions</span>
                  </div>
                  <div>
                    <strong>Structured automatically</strong>
                    <span>Project plan, task queue, and proposal-ready context</span>
                  </div>
                </div>
              </InteractivePanel>
            </div>
          </Reveal>
        </MotionSection>

        <MotionSection id="why" className="landing-section" depth={26}>
          <Reveal className="section-intro" distance={24}>
            <span className="section-intro__eyebrow">Why ConsultWAi</span>
            <h2>The payoff is less friction, better organization, and more time spent actually advising.</h2>
          </Reveal>

          <div className="benefits-grid">
            {benefits.map((benefit, index) => (
              <Reveal key={benefit} delay={index * 60} distance={22}>
                <InteractivePanel className="benefit-card" intensity={0.8}>
                  <CheckCircle2 />
                  <span>{benefit}</span>
                </InteractivePanel>
              </Reveal>
            ))}
          </div>
        </MotionSection>

        <MotionSection className="landing-section" depth={22}>
          <Reveal className="founder-section" distance={26}>
            <div className="founder-section__copy">
              <span className="section-intro__eyebrow">Founder</span>
              <h2>Built from a real consulting workflow problem.</h2>
              <p>
                I&apos;m a Computer Science senior at UC Santa Cruz. During my internship with an IT company, I saw how much time consultants lost building proposals manually and working across disconnected tools. That experience led me to build ConsultWAi-a modern consulting platform that uses AI to reduce friction from discovery through delivery.
              </p>
            </div>

            <div className="founder-section__visual">
              <InteractivePanel className="founder-photo-shell" intensity={0.74}>
                <div className="founder-photo">
                  <img
                    src="/founder-hero.jpg"
                    alt="ConsultWAi founder in a dark suit standing outdoors near the waterfront."
                    loading="lazy"
                  />
                </div>
              </InteractivePanel>
            </div>
          </Reveal>
        </MotionSection>

        <MotionSection id="contact" className="landing-section" depth={22}>
          <Reveal className="cta-panel" distance={28}>
            <span className="section-intro__eyebrow">Get Started</span>
            <h2>Join the future of consulting operations.</h2>
            <p>
              Replace scattered notes, repetitive formatting, and disconnected follow-up with an AI-powered workflow that feels inevitable once you use it.
            </p>
            <div className="landing-hero__actions">
              <Link to="/login" className="landing-button landing-button--primary landing-button--lg">
                Create your workspace
                <ArrowRight />
              </Link>
              <button
                type="button"
                className="landing-button landing-button--secondary landing-button--lg"
                onClick={() => scrollToSection("features")}
              >
                Explore the feature set
              </button>
            </div>
          </Reveal>
        </MotionSection>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer__brand">
          <Logo asLink={false} />
          <p>AI-powered consulting workflow infrastructure.</p>
        </div>
        <div className="landing-footer__links">
          {navItems.map((item) => (
            <button key={item.id} type="button" onClick={() => scrollToSection(item.id)}>
              {item.label}
            </button>
          ))}
          <Link to="/login">Login</Link>
        </div>
      </footer>
    </div>
  )
}
