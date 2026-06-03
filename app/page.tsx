"use client";

import { useState } from "react";

import PremiumLanding  from "@/components/landing/PremiumLanding";
import PremiumLogin    from "@/components/landing/PremiumLogin";
import OnboardingFlow  from "@/components/landing/OnboardingFlow";
import Sidebar         from "@/components/layout/Sidebar";
import DashboardContainer from "@/components/layout/DashboardContainer";
import ConversationsView  from "@/views/ConversationsView";
import InsightsView       from "@/views/InsightsView";
import CustomersView      from "@/views/CustomersView";
import SettingsView       from "@/views/SettingsView";

type Screen = "landing" | "login" | "onboarding-1" | "onboarding-2" | "dashboard";

/* ═══════════════════════════════════════════════════════════════════════════
   DESIGN TOKENS
   Background:        #F5F6F8
   Secondary surface: #ECEFF2
   Shadow tone:       #D8DDE3
   Typography:        #111111
   Secondary text:    #737A84
   Accent:            #A3AAB5
   ═══════════════════════════════════════════════════════════════════════════ */
const CSS = `
  /* ── Base reset ──────────────────────────────────────────────────────────── */
  .sa *, .sa *::before, .sa *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  /* ── Root shell — full viewport, no scroll ──────────────────────────────── */
  .sa {
    position: fixed;
    inset: 0;
    background: radial-gradient(ellipse at 62% 42%, #E6EAF6 0%, #CDD3E4 48%, #BEC5D6 100%);
    font-family: "Inter", -apple-system, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    overflow: hidden;
    color: #111111;
  }

  /* Film grain overlay (monochrome, spec: subtle) */
  .sa-grain {
    position: fixed;
    inset: 0;
    z-index: 800;
    pointer-events: none;
    opacity: 0.038;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
    background-size: 112px;
  }

  /* ── Navigation ──────────────────────────────────────────────────────────── */
  .sa-nav {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 60;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 52px 0 96px;
  }

  .sa-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #111111;
    cursor: default;
    user-select: none;
  }

  .sa-logo-mark {
    display: block;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: radial-gradient(circle at 34% 34%, #FFFFFF 0%, #E8EBF0 52%, #D4D9E0 100%);
    border: 1px solid #D8DDE3;
    box-shadow: 0 1px 6px rgba(0,0,0,0.07), inset 0 -1px 0 rgba(0,0,0,0.04);
    flex-shrink: 0;
  }

  .sa-nav-links {
    display: flex;
    align-items: center;
    gap: 44px;
  }

  .sa-nav-link {
    font-size: 11.5px;
    font-weight: 500;
    letter-spacing: 0.008em;
    color: #737A84;
    cursor: pointer;
    transition: color 180ms ease;
    user-select: none;
  }
  .sa-nav-link:hover { color: #111111; }

  .sa-nav-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 9px 20px;
    border: 1px solid #D8DDE3;
    border-radius: 999px;
    background: rgba(255,255,255,0.68);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    font: 500 11.5px/1 "Inter", sans-serif;
    color: #111111;
    cursor: pointer;
    letter-spacing: 0.008em;
    transition: background 220ms ease,
                border-color 220ms ease,
                box-shadow 220ms ease;
  }
  .sa-nav-btn:hover {
    background: rgba(255,255,255,0.94);
    border-color: #A3AAB5;
    box-shadow: 0 4px 18px rgba(0,0,0,0.055);
  }

  /* ── Hero — two-column grid ──────────────────────────────────────────── */
  .sa-hero {
    position: relative; /* anchor for full-width absolute canvas */
    width: 100%;
    height: 100vh;
    display: grid;
    grid-template-columns: 38fr 62fr;
    grid-template-rows: 1fr;
    overflow: hidden;
  }

  /* ── Left column ─────────────────────────────────────────────────────────── */
  .sa-left {
    position: relative;
    z-index: 10;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 110px 48px 80px 96px;
    overflow: hidden;
    transition: opacity 0.65s cubic-bezier(.4,0,1,1),
                transform 1.40s cubic-bezier(.7,0,.3,1);
  }

  /* ── Left column — exit during portal entry ─────────────────────────────── */
  .sa.entering .sa-left {
    opacity: 0;
    transform: translateX(-48px);
    pointer-events: none;
  }

  /* Lock all interaction while entering */
  .sa.entering .sa-nav {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.4s ease;
  }

  /* ── Eyebrow ─────────────────────────────────────────────────────────────── */
  .sa-eyebrow {
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.20em;
    text-transform: uppercase;
    color: #A3AAB5;
    margin-bottom: 26px;
    animation: saUp 1.3s cubic-bezier(.16,1,.3,1) both 0.04s;
  }

  /* Spec: 2px rule under eyebrow */
  .sa-eyebrow::after {
    content: "";
    display: block;
    width: 24px;
    height: 1px;
    background: #D8DDE3;
    margin-top: 12px;
  }

  /* ── Headline — spec: 92px weight 300 line-height 0.95 ls -0.05em ─────────── */
  .sa-h1 {
    font-size: clamp(52px, 6.4vw, 92px);
    font-weight: 300;
    line-height: 0.95;
    letter-spacing: -0.05em;
    color: #111111;
    margin: 0 0 34px;
    animation: saUp 1.3s cubic-bezier(.16,1,.3,1) both 0.12s;
  }

  .sa-h1-muted {
    color: #A3AAB5;
  }

  /* ── Body — spec: 24px weight 400 line-height 1.6 ─────────────────────────── */
  .sa-desc {
    font-size: clamp(15px, 1.4vw, 18px);
    font-weight: 400;
    line-height: 1.68;
    color: #737A84;
    max-width: 400px;
    margin: 0 0 52px;
    animation: saUp 1.3s cubic-bezier(.16,1,.3,1) both 0.20s;
  }

  /* ── CTA ─────────────────────────────────────────────────────────────────── */
  .sa-cta {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    font-family: "Inter", sans-serif;
    animation: saUp 1.3s cubic-bezier(.16,1,.3,1) both 0.28s;
    transition: opacity 300ms ease;
  }
  .sa-cta:disabled {
    cursor: default;
    opacity: 0.38;
  }

  .sa-cta-label {
    font-size: 13.5px;
    font-weight: 500;
    letter-spacing: -0.01em;
    color: #111111;
    transition: opacity 300ms ease;
  }
  .sa-cta:not(:disabled):hover .sa-cta-label { opacity: 0.64; }

  .sa-cta-ring {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    border: 1px solid #D8DDE3;
    color: #111111;
    font-size: 16px;
    transition: transform  440ms cubic-bezier(.16,1,.3,1),
                border-color 280ms ease,
                background   280ms ease,
                color        280ms ease;
  }
  .sa-cta:not(:disabled):hover .sa-cta-ring {
    transform: translateX(6px);
    border-color: #111111;
    background: #111111;
    color: #F5F6F8;
  }

  /* ── Scroll cue ─────────────────────────────────────────────────────────── */
  .sa-scroll {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 80px;
    font-size: 9.5px;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #A3AAB5;
    animation: saUp 1.3s cubic-bezier(.16,1,.3,1) both 0.36s;
  }

  .sa-scroll-track {
    position: relative;
    width: 1px;
    height: 36px;
    background: #D8DDE3;
    overflow: hidden;
  }
  .sa-scroll-track::after {
    content: "";
    position: absolute;
    top: -100%;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(180deg, transparent 0%, #A3AAB5 50%, transparent 100%);
    animation: saScroll 2.6s ease-in-out infinite;
  }
  @keyframes saScroll {
    0%   { top: -100%; }
    50%  { top: 100%;  }
    100% { top: -100%; }
  }

  /* ── Right column — full-width atmospheric canvas ────────────────────── */
  .sa-right {
    position: absolute; /* removed from grid, covers full hero */
    inset: 0;
    z-index: 0;          /* behind text column (z-index: 10) */
    overflow: hidden;
    pointer-events: none; /* clicks pass through to text column */
  }

  /* Vertical label */
  .sa-side-label {
    position: absolute;
    right: 22px;
    top: 50%;
    z-index: 30;
    transform: translateY(-50%) rotate(90deg);
    transform-origin: center center;
    font-size: 8px;
    font-weight: 500;
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: #A3AAB5;
    white-space: nowrap;
    pointer-events: none;
    user-select: none;
  }

  /* ── Keyframe animations ─────────────────────────────────────────────────── */
  @keyframes saUp {
    from { opacity: 0; transform: translateY(26px); }
    to   { opacity: 1; transform: translateY(0);    }
  }

  /* ── Responsive ──────────────────────────────────────────────────────────── */
  @media (max-width: 1120px) {
    .sa-nav  { padding-left: 56px; }
    .sa-left { padding-left: 56px; }
    .sa-hero { grid-template-columns: 42fr 58fr; }
  }

  @media (max-width: 880px) {
    .sa-hero { grid-template-columns: 1fr; }
    .sa-right {
      position: absolute;
      inset: 0;
      z-index: 0;
      opacity: 0.45;
    }
    .sa-left { z-index: 5; padding-top: 88px; }
    .sa-nav-links, .sa-side-label { display: none; }
  }

  @media (max-width: 560px) {
    .sa-nav  { padding: 0 20px; }
    .sa-left { padding: 80px 24px 60px; }
    .sa-nav-btn, .sa-nav-links { display: none; }
    .sa-scroll { display: none; }
  }
`;

/* ═══════════════════════════════════════════════════════════════════════════
   Landing Hero — manages entry animation state
   ═══════════════════════════════════════════════════════════════════════════ */
interface HeroProps {
  onEnterComplete: () => void;
}

function LandingHero({ onEnterComplete }: HeroProps) {
  const [entering, setEntering] = useState(false);

  const handleEnter = () => {
    if (entering) return;   // guard against double-click
    setEntering(true);
  };

  return (
    <>
      <style>{CSS}</style>

      <div className={`sa${entering ? " entering" : ""}`}>
        {/* Film grain */}
        <div className="sa-grain" aria-hidden="true" />

        {/* ── Navigation ── */}
        <header className="sa-nav">
          <div className="sa-logo">
            <span className="sa-logo-mark" aria-hidden="true" />
            SHOPASSIST
          </div>

          <nav className="sa-nav-links" aria-label="Main navigation">
            <span className="sa-nav-link">Product</span>
            <span className="sa-nav-link">How it works</span>
            <span className="sa-nav-link">Integrations</span>
            <span className="sa-nav-link">Pricing</span>
          </nav>

          <button
            className="sa-nav-btn"
            onClick={handleEnter}
            disabled={entering}
            type="button"
          >
            Login <span aria-hidden="true">↗</span>
          </button>
        </header>

        {/* ── Hero grid ── */}
        <section className="sa-hero" aria-label="Hero">

          {/* Left — editorial copy */}
          <div className="sa-left">
            <p className="sa-eyebrow">Customer support, reimagined.</p>

            <h1 className="sa-h1">
              Understand.<br />
              Respond.<br />
              <span className="sa-h1-muted">Resolve.</span>
            </h1>

            <p className="sa-desc">
              ShopAssist AI listens to every message, understands
              the emotion, and takes the right action —
              silently, instantly.
            </p>

            {/* CTA triggers portal entry animation, not an instant route change */}
            <button
              className="sa-cta"
              onClick={handleEnter}
              disabled={entering}
              type="button"
              aria-label="Enter ShopAssist"
            >
              <span className="sa-cta-label">
                {entering ? "Entering…" : "Enter ShopAssist"}
              </span>
              <span className="sa-cta-ring" aria-hidden="true">→</span>
            </button>

            <div className="sa-scroll" aria-hidden="true">
              <span className="sa-scroll-track" />
              Scroll to explore
            </div>
          </div>

          {/* Right — sculptural portal  (receives entering flag + completion CB) */}
          <div className="sa-right" aria-hidden="true">
            <p className="sa-side-label">AI that feels human</p>
          </div>

        </section>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Page router — landing + preserved app screens (no logic changes)
   ═══════════════════════════════════════════════════════════════════════════ */
export default function Page() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [name,   setName]   = useState("Batchujatadhar93");
  const [topic,  setTopic]  = useState("");
  const [dashboardTab, setDashboardTab] = useState("Dashboard");

  /* Landing — portal entry animation completes → navigate to login */
  if (screen === "landing") {
    return <PremiumLanding onEnterComplete={() => setScreen("login")} />;
  }

  /* All other screens — original layout/logic untouched */
  return (
    <main className="min-h-screen overflow-hidden bg-gradient-to-br from-[#f8fbff] via-[#f3f7fd] to-white p-4 md:p-7">

      {screen === "login" && (
        <PremiumLogin 
          onBack={() => setScreen("landing")} 
          onLogin={() => setScreen("onboarding-1")} 
        />
      )}

      {(screen === "onboarding-1" || screen === "onboarding-2") && (
        <section className="flex min-h-[92vh] items-center justify-center">
          <OnboardingFlow
            step={screen === "onboarding-1" ? 1 : 2}
            name={name}
            setName={setName}
            topic={topic}
            setTopic={setTopic}
            onContinue={() => setScreen("onboarding-2")}
            onSubmit={() => setScreen("dashboard")}
          />
        </section>
      )}

      {screen === "dashboard" && (
        <section className="relative mx-auto flex h-[92vh] max-w-[1400px]">
          {/* Dashboard Ambient Glows */}
          <div className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden">
            <div className="absolute w-[800px] h-[800px] bg-violet-400/10 rounded-full blur-[120px] mix-blend-multiply animate-pulse" />
            <div className="absolute -left-[10%] top-[10%] w-[500px] h-[500px] bg-indigo-300/15 rounded-full blur-[100px] mix-blend-multiply" />
            <div className="absolute -right-[10%] bottom-[10%] w-[600px] h-[600px] bg-purple-300/15 rounded-full blur-[100px] mix-blend-multiply" />
          </div>
          
          <div className="relative z-10 flex w-full h-full gap-6 p-2">
            <Sidebar activeTab={dashboardTab} onTabChange={setDashboardTab} />
            {dashboardTab === "Dashboard" ? (
              <DashboardContainer name={name} />
            ) : dashboardTab === "Conversations" ? (
              <ConversationsView />
            ) : dashboardTab === "AI Insights" ? (
              <InsightsView />
            ) : dashboardTab === "Customers" ? (
              <CustomersView />
            ) : dashboardTab === "Settings" ? (
              <SettingsView />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl">
                <div className="w-16 h-16 rounded-full bg-violet-100 flex items-center justify-center text-violet-500 mb-4 shadow-sm">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-slate-800">No Data Available</h2>
                <p className="text-sm font-medium text-slate-500 mt-2">The {dashboardTab} workspace has not been populated with data yet.</p>
              </div>
            )}
          </div>
        </section>
      )}

    </main>
  );
}
