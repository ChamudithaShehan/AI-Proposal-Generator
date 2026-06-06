import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ProposalAI — AI-Powered Business Proposal Generator",
  description:
    "Generate professional enterprise proposals automatically from a simple business description. Smart AI analysis, template selection, and DOCX/PDF export.",
};

const FEATURES = [
  {
    icon: "🧠",
    title: "AI-Powered Analysis",
    desc: "Our AI extracts project type, industry, modules, tech stack, timeline, and budget from your plain-language description.",
    color: "#4a90d9",
  },
  {
    icon: "📋",
    title: "Smart Templates",
    desc: "9 enterprise-grade templates for ERP, POS, CRM, Mobile, AI solutions, and more — auto-selected by a rule engine.",
    color: "#7c3aed",
  },
  {
    icon: "💬",
    title: "Follow-Up Q&A",
    desc: "Missing details? AI asks intelligent, context-aware follow-up questions to fill the gaps before generating.",
    color: "#10b981",
  },
  {
    icon: "⚡",
    title: "Real-Time Streaming",
    desc: "Watch your proposal sections appear in real-time as AI writes them — section by section, live.",
    color: "#f59e0b",
  },
  {
    icon: "📄",
    title: "DOCX & PDF Export",
    desc: "Download professionally formatted DOCX files with cover pages, branded headers, tables, and signature blocks.",
    color: "#ef4444",
  },
  {
    icon: "⚙️",
    title: "Rule Engine",
    desc: "Configurable JSON rule engine automatically selects templates and adjusts sections based on your project context.",
    color: "#06b6d4",
  },
];

const PROPOSAL_TYPES = [
  "ERP System", "POS System", "Mobile App", "Web Application",
  "Inventory System", "CRM Platform", "AI Solution",
  "Academic Project", "Software Quotation",
];

const STATS = [
  { value: "9", label: "Template Types" },
  { value: "AI", label: "Powered Analysis" },
  { value: "DOCX", label: "& PDF Export" },
  { value: "< 2min", label: "Generation Time" },
];

export default function LandingPage() {
  return (
    <div className="page-wrapper">
      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="hero" aria-labelledby="hero-headline">
        <div className="hero-orb-1" aria-hidden="true" />
        <div className="hero-orb-2" aria-hidden="true" />

        <div className="container" style={{ textAlign: "center", position: "relative", zIndex: 1 }}>
          <div className="animate-fade-in-up">
            <span className="badge badge-primary" style={{ marginBottom: 24, display: "inline-flex" }}>
              <span>✦</span> AI-Powered Enterprise Proposal Generator
            </span>
          </div>

          <h1
            id="hero-headline"
            className="display-xl animate-fade-in-up stagger-1"
            style={{ marginBottom: 24, maxWidth: 840, margin: "0 auto 24px" }}
          >
            Generate{" "}
            <span className="text-gradient">Professional Proposals</span>
            <br />in Minutes — Not Days
          </h1>

          <p
            className="animate-fade-in-up stagger-2"
            style={{
              fontSize: "1.2rem",
              color: "var(--text-secondary)",
              maxWidth: 600,
              margin: "0 auto 40px",
              lineHeight: 1.7,
            }}
          >
            Describe your project in plain English. Our AI analyzes your needs,
            selects the best template, and generates a complete enterprise-grade
            proposal — ready to download.
          </p>

          <div
            className="animate-fade-in-up stagger-3"
            style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}
          >
            <Link href="/generator" className="btn btn-primary btn-xl" id="hero-cta-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              Start Generating Free
            </Link>
            <Link href="/templates" className="btn btn-secondary btn-xl" id="hero-templates-btn">
              View Templates
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </Link>
          </div>

          {/* Proposal type pills */}
          <div
            className="animate-fade-in-up stagger-4"
            style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 48 }}
          >
            {PROPOSAL_TYPES.map((type) => (
              <span key={type} className="badge badge-muted" style={{ fontSize: "0.8rem" }}>
                {type}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats Bar ───────────────────────────────────────── */}
      <section style={{ background: "var(--bg-surface)", borderBottom: "1px solid var(--border)", borderTop: "1px solid var(--border)" }} aria-label="Key statistics">
        <div className="container">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", padding: "32px 0" }}>
            {STATS.map((stat, i) => (
              <div
                key={i}
                style={{
                  textAlign: "center",
                  borderRight: i < 3 ? "1px solid var(--border)" : "none",
                  padding: "0 24px",
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "2rem",
                    fontWeight: 800,
                    color: "var(--accent)",
                    marginBottom: 4,
                  }}
                >
                  {stat.value}
                </div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: 500 }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ────────────────────────────────────── */}
      <section style={{ padding: "100px 0" }} aria-labelledby="how-it-works">
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <h2 id="how-it-works" className="display-md" style={{ marginBottom: 16 }}>
              How It Works
            </h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "1.05rem", maxWidth: 500, margin: "0 auto" }}>
              From raw description to polished DOCX in four simple steps.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24, position: "relative" }}>
            {[
              { step: "01", icon: "✍️", title: "Describe", desc: "Type your project idea in plain language — no technical knowledge needed." },
              { step: "02", icon: "🧩", title: "AI Analyzes", desc: "AI extracts project type, modules, tech stack, timeline & budget." },
              { step: "03", icon: "🎨", title: "Template Selected", desc: "Rule engine picks the best template. AI fills in missing details with follow-up questions." },
              { step: "04", icon: "📥", title: "Download", desc: "Your professional proposal is ready. Export as DOCX or PDF instantly." },
            ].map((item, i) => (
              <div
                key={i}
                className="card"
                style={{ textAlign: "center", position: "relative", paddingTop: 32 }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: -16,
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: "var(--accent-gradient)",
                    color: "white",
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    boxShadow: "0 4px 12px rgba(74, 144, 217, 0.4)",
                  }}
                >
                  {item.step}
                </div>
                <div style={{ fontSize: "2.5rem", marginBottom: 16 }}>{item.icon}</div>
                <h3 style={{ fontSize: "1.1rem", marginBottom: 8, fontFamily: "var(--font-display)" }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Grid ───────────────────────────────────── */}
      <section
        style={{ padding: "80px 0", background: "var(--bg-surface)", borderTop: "1px solid var(--border)" }}
        aria-labelledby="features-heading"
      >
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <h2 id="features-heading" className="display-md" style={{ marginBottom: 16 }}>
              Everything You Need
            </h2>
            <p style={{ color: "var(--text-secondary)", maxWidth: 480, margin: "0 auto" }}>
              A complete AI-powered proposal system built for professionals.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
            {FEATURES.map((f, i) => (
              <article
                key={i}
                className="card"
                style={{ borderLeft: `3px solid ${f.color}` }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    background: `${f.color}18`,
                    borderRadius: "var(--radius-md)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.5rem",
                    marginBottom: 16,
                  }}
                >
                  {f.icon}
                </div>
                <h3 style={{ fontSize: "1rem", marginBottom: 8, fontFamily: "var(--font-display)" }}>
                  {f.title}
                </h3>
                <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.65 }}>
                  {f.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Bottom ──────────────────────────────────────── */}
      <section style={{ padding: "100px 24px", textAlign: "center" }} aria-labelledby="cta-heading">
        <div
          style={{
            maxWidth: 700,
            margin: "0 auto",
            padding: "64px 48px",
            background: "var(--bg-card)",
            border: "1px solid var(--border-strong)",
            borderRadius: "var(--radius-xl)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: "var(--accent-gradient)",
            }}
          />
          <h2 id="cta-heading" className="display-md" style={{ marginBottom: 16 }}>
            Ready to Write Your First Proposal?
          </h2>
          <p style={{ color: "var(--text-secondary)", marginBottom: 32, fontSize: "1.05rem" }}>
            Generate a complete enterprise proposal in under 2 minutes.
            <br />
            No login required. No subscription. Just describe and download.
          </p>
          <Link href="/generator" className="btn btn-primary btn-xl" id="bottom-cta-btn">
            Generate My Proposal Now
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer
        style={{
          borderTop: "1px solid var(--border)",
          padding: "32px 24px",
          textAlign: "center",
          color: "var(--text-muted)",
          fontSize: "0.85rem",
          background: "var(--bg-surface)",
        }}
        role="contentinfo"
      >
        <p>
          ProposalAI &mdash; AI-Powered Business Proposal Generator &mdash;{" "}
          <span style={{ color: "var(--text-muted)" }}>
            Built with Next.js 16 + Gemini AI
          </span>
        </p>
      </footer>
    </div>
  );
}
