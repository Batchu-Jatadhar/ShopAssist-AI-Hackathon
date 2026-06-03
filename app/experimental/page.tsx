"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { CoreState, EmotionState } from "@/components/landing/EnergyCoreScene";
import { conversationService } from "@/src/services/conversationService";
import type { ChatResponse } from "@/src/types/conversation";
import { useToast } from "@/src/components/layout/ToastProvider";

/* Canvas is SSR-incompatible — load client-side only */
const EnergyCoreScene = dynamic(() => import("@/components/landing/EnergyCoreScene"), {
  ssr: false,
  loading: () => null,
});

/* ─────────────────────────────────────────────────────────────────────────────
   INLINE STYLES
   Scoped under .ev prefix to prevent collisions
───────────────────────────────────────────────────────────────────────────── */
const CSS = `
  /* Import */
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap');

  /* Reset */
  .ev *, .ev *::before, .ev *::after {
    box-sizing: border-box; margin: 0; padding: 0;
  }

  /* ── Shell ── */
  .ev {
    position: fixed;
    inset: 0;
    font-family: "Inter", -apple-system, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
    color: #111;
    /* Slightly darker icy-blue background to make white glows pop */
    background: radial-gradient(ellipse at 50% 50%, #f0f4fa 0%, #e4ecf6 40%, #d8e2f0 70%, #cad6e8 100%);
  }

  /* ── Film grain — lighter for cleaner luxury feel ── */
  .ev-grain {
    position: fixed; inset: 0; z-index: 900; pointer-events: none; opacity: 0.028;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
    background-size: 112px;
  }

  /* ── Canvas layer — fills entire viewport ── */
  .ev-canvas-layer {
    position: absolute; inset: 0; z-index: 0;
  }

  /* Vignette + horizon depth fade — subtle atmospheric edges */
  .ev-vignette {
    position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background:
      radial-gradient(
        ellipse 90% 85% at 58% 46%,
        transparent 40%,
        rgba(200, 210, 225, 0.06) 65%,
        rgba(180, 195, 215, 0.12) 100%
      );
  }

  /* Horizon depth gradient — subtle atmospheric fade */
  .ev-horizon {
    position: absolute; bottom: 0; left: 0; right: 0; z-index: 1;
    height: 38%; pointer-events: none;
    background: linear-gradient(
      to top,
      rgba(210, 218, 230, 0.08) 0%,
      transparent 100%
    );
  }

  /* ── Nav ── */
  .ev-nav {
    position: absolute; top: 0; left: 0; right: 0; z-index: 50;
    height: 62px;
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 48px;
    transition: opacity 0.5s ease;
  }
  .ev.entering .ev-nav { opacity: 0; pointer-events: none; }

  .ev-logo {
    display: flex; align-items: center; gap: 10px;
    font-size: 12.5px; font-weight: 600; letter-spacing: 0.08em;
    text-transform: uppercase; color: #1a2035; user-select: none;
  }

  .ev-logo-orb {
    width: 26px; height: 26px; border-radius: 50%;
    background: radial-gradient(circle at 50% 50%, #ffffff 20%, #c8dcff 60%, #a0bfee 100%);
    border: 2px solid #6b8fff;
    box-shadow: 0 0 16px rgba(107, 143, 255, 0.7), inset 0 0 8px #ffffff;
    flex-shrink: 0;
  }

  .ev-nav-links {
    position: absolute; left: 50%; transform: translateX(-50%);
    display: flex; align-items: center; gap: 44px;
  }

  .ev-nav-link {
    font-size: 11.5px; font-weight: 500; letter-spacing: 0.01em;
    color: #5a6478; cursor: pointer; transition: color 180ms ease;
    user-select: none;
  }
  .ev-nav-link:hover { color: #1a2035; }

  .ev-nav-cta {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 9px 22px;
    border: 1px solid rgba(160,190,240,0.5);
    border-radius: 999px;
    background: rgba(255,255,255,0.65);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    font: 500 11.5px/1 "Inter", sans-serif;
    color: #1a2035; cursor: pointer; letter-spacing: 0.01em;
    transition: all 220ms ease;
  }
  .ev-nav-cta:hover {
    background: rgba(255,255,255,0.90);
    border-color: rgba(120,160,220,0.6);
    box-shadow: 0 4px 20px rgba(80,120,220,0.10);
  }

  /* ── Hero layout ── */
  .ev-hero {
    position: relative; width: 100%; height: 100vh;
    display: grid; grid-template-columns: 42fr 58fr;
    overflow: hidden;
  }

  /* ── Left column ── */
  .ev-left {
    position: relative; z-index: 10;
    display: flex; flex-direction: column; justify-content: center;
    padding: 100px 48px 80px 96px;
    transition: opacity 0.6s cubic-bezier(.4,0,1,1),
                transform 1.4s cubic-bezier(.7,0,.3,1);
  }
  .ev.entering .ev-left { opacity: 0; transform: translateX(-52px); pointer-events: none; }

  /* Eyebrow */
  .ev-eyebrow {
    font-size: 10px; font-weight: 500;
    letter-spacing: 0.22em; text-transform: uppercase;
    color: #8a96b0; margin-bottom: 28px;
    animation: evUp 1.2s cubic-bezier(.16,1,.3,1) both 0.05s;
  }
  .ev-eyebrow::after {
    content: ""; display: block;
    width: 22px; height: 1px;
    background: rgba(140,160,210,0.4);
    margin-top: 12px;
  }

  /* Headline */
  .ev-h1 {
    font-size: clamp(52px, 6.5vw, 96px);
    font-weight: 300;
    line-height: 0.92;
    letter-spacing: -0.055em;
    color: #0d1225;
    margin: 0 0 32px;
    animation: evUp 1.2s cubic-bezier(.16,1,.3,1) both 0.12s;
  }
  .ev-h1-accent {
    /* Blue-violet gradient for "Resolve." */
    background: linear-gradient(135deg, #6b8fff 0%, #8b6fff 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Description */
  .ev-desc {
    font-size: clamp(14px, 1.3vw, 17px);
    font-weight: 400;
    line-height: 1.70;
    color: #5a6478;
    max-width: 380px;
    margin: 0 0 50px;
    animation: evUp 1.2s cubic-bezier(.16,1,.3,1) both 0.20s;
  }

  /* CTAs */
  .ev-ctas {
    display: flex; align-items: center; gap: 24px;
    animation: evUp 1.2s cubic-bezier(.16,1,.3,1) both 0.28s;
    flex-wrap: wrap;
  }

  /* Primary CTA — solid gradient pill (matches reference blue-purple) */
  .ev-cta-primary {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 14px 28px;
    border: none; border-radius: 999px;
    background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%);
    color: #ffffff;
    font: 600 13.5px/1 "Inter", sans-serif;
    letter-spacing: 0.005em;
    cursor: pointer;
    box-shadow: 0 12px 36px rgba(59, 130, 246, 0.5),
                0 4px 12px rgba(59, 130, 246, 0.3);
    transition: all 280ms cubic-bezier(.16,1,.3,1);
    position: relative; overflow: hidden;
  }
  .ev-cta-primary::before {
    content: "";
    position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 60%);
    border-radius: inherit;
    pointer-events: none;
  }
  .ev-cta-primary:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 14px 42px rgba(90, 120, 255, 0.45),
                0 4px 12px rgba(90, 120, 255, 0.30);
  }
  .ev-cta-primary:disabled {
    opacity: 0.6; cursor: default; transform: none;
  }
  .ev-cta-primary-arrow {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; border-radius: 50%;
    background: rgba(255,255,255,0.2);
    font-size: 13px; line-height: 1;
    transition: transform 300ms cubic-bezier(.16,1,.3,1);
  }
  .ev-cta-primary:hover .ev-cta-primary-arrow { transform: translateX(3px); }

  /* Secondary CTA — watch */
  .ev-cta-secondary {
    display: inline-flex; align-items: center; gap: 12px;
    background: none; border: none; padding: 0;
    cursor: pointer; font-family: "Inter", sans-serif;
    color: #3a4460;
    font-size: 13px; font-weight: 500;
    transition: opacity 220ms ease;
  }
  .ev-cta-secondary:hover { opacity: 0.72; }

  .ev-play-btn {
    width: 38px; height: 38px; border-radius: 50%;
    background: rgba(255,255,255,0.70);
    border: 1px solid rgba(140,170,230,0.4);
    backdrop-filter: blur(10px);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 4px 16px rgba(80,120,220,0.10);
    transition: all 280ms ease;
    flex-shrink: 0;
  }
  .ev-cta-secondary:hover .ev-play-btn {
    background: rgba(255,255,255,0.90);
    box-shadow: 0 6px 22px rgba(80,120,220,0.18);
  }

  /* Scroll cue */
  .ev-scroll {
    display: flex; align-items: flex-end; gap: 12px;
    margin-top: 72px;
    font-size: 9px; font-weight: 500;
    letter-spacing: 0.22em; text-transform: uppercase;
    color: #8a96b0;
    animation: evUp 1.2s cubic-bezier(.16,1,.3,1) both 0.36s;
  }
  .ev-scroll-track-container {
    display: flex; flex-direction: column; align-items: center; gap: 4px;
  }
  .ev-scroll-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: #4488ff;
    box-shadow: 0 0 12px #4488ff, 0 0 4px #ffffff;
    animation: evPulse 2.4s ease-in-out infinite;
  }
  .ev-scroll-track {
    position: relative; width: 1px; height: 40px;
    background: rgba(140,160,210,0.4); overflow: hidden;
  }
  .ev-scroll-track::after {
    content: ""; position: absolute; top: -100%; left: 0;
    width: 100%; height: 100%;
    background: linear-gradient(180deg, transparent 0%, #8a96b0 50%, transparent 100%);
    animation: evScroll 2.4s ease-in-out infinite;
  }
  @keyframes evScroll { 0% { top: -100%; } 50% { top: 100%; } 100% { top: -100%; } }
  @keyframes evPulse  { 0%,100% { opacity: 0.5; transform: scale(1); } 50% { opacity: 1; transform: scale(1.3); } }
  @keyframes evFlow   { 0% { transform: translate(0, 0) scale(1); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(30vw, -15vh) scale(0); opacity: 0; } }

  /* ── Keyframes ── */
  @keyframes evUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Entering overlay ── */
  .ev-enter-overlay {
    position: fixed; inset: 0; z-index: 500;
    background: radial-gradient(ellipse at center, #e8f0ff 0%, #d0e4ff 40%, #ffffff 100%);
    pointer-events: none;
    opacity: 0;
    transition: opacity 400ms ease;
  }
  .ev.entering .ev-enter-overlay { opacity: 1; }

  /* ── Workspace reveal shell ── */
  .ev-workspace {
    position: fixed; inset: 0; z-index: 100;
    opacity: 0; pointer-events: none;
    transition: opacity 1.2s cubic-bezier(.4,0,.2,1) 0.6s;
  }
  .ev-workspace.visible { opacity: 1; pointer-events: all; }

  /* ── Side label ── */
  .ev-side-label {
    position: absolute; right: 20px; top: 50%; z-index: 30;
    transform: translateY(-50%) rotate(90deg);
    font-size: 8px; font-weight: 500; letter-spacing: 0.28em;
    text-transform: uppercase; color: #8a96b0;
    white-space: nowrap; pointer-events: none; user-select: none;
    animation: evUp 1.2s cubic-bezier(.16,1,.3,1) both 0.44s;
  }

  /* ── Responsive ── */
  @media (max-width: 1100px) {
    .ev-nav { padding: 0 40px; }
    .ev-left { padding-left: 56px; }
  }
  @media (max-width: 900px) {
    .ev-hero { grid-template-columns: 1fr; }
    .ev-left { z-index: 5; padding-top: 100px; }
    .ev-nav-links { display: none; }
    .ev-side-label { display: none; }
  }
  @media (max-width: 560px) {
    .ev-nav { padding: 0 20px; }
    .ev-left { padding: 88px 24px 60px; }
    .ev-nav-cta, .ev-nav-links { display: none; }
    .ev-scroll { display: none; }
  }
`;

/* ─────────────────────────────────────────────────────────────────────────────
   SUPPORT DASHBOARD
   The interactive UI that surrounds the AI Orb
───────────────────────────────────────────────────────────────────────────── */
function SupportDashboard({
  visible,
  emotionState,
  onEmotionChange,
  onBack,
}: {
  visible: boolean;
  emotionState: EmotionState;
  onEmotionChange: (s: EmotionState) => void;
  onBack: () => void;
}) {
  const [messages, setMessages] = useState<{text: string; sender: 'user'|'ai'}[]>([]);
  const [inputText, setInputText] = useState("");
  const [dataFlows, setDataFlows] = useState<{id: number}[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  
  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResponse, setLastResponse] = useState<ChatResponse | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || isProcessing) return;
    const userMsg = inputText.trim();
    setMessages(prev => [...prev, {text: userMsg, sender: 'user'}]);
    setInputText("");
    setIsProcessing(true);
    
    // Trigger visual data flow to orb
    const flowId = Date.now();
    setDataFlows(prev => [...prev, {id: flowId}]);
    setTimeout(() => {
      setDataFlows(prev => prev.filter(f => f.id !== flowId));
    }, 1500);
    
    try {
      const data = await conversationService.sendMessage({
        session_id: sessionId,
        user_id: "demo_user",
        message: userMsg
      });
      
      setLastResponse(data);
      
      let nextEmotion: EmotionState = "neutral";
      const em = (data.emotion || "").toLowerCase();
      if (em === "angry" || em === "frustrated") nextEmotion = "angry";
      else if (em === "positive") nextEmotion = "positive";
      
      onEmotionChange(nextEmotion);
      
      setMessages(prev => [...prev, {text: data.response, sender: 'ai'}]);
    } catch (err) {
      const msg = (err as {message?: string})?.message || "Error connecting to AI backend.";
      toast(msg, "error");
      setMessages(prev => [...prev, {text: msg, sender: 'ai'}]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className={`ev-workspace${visible ? " visible" : ""}`}
      style={{
        background: "radial-gradient(ellipse at 62% 42%, rgba(240,244,252,0.4) 0%, rgba(225,230,244,0.75) 48%, rgba(215,222,238,0.92) 100%)",
        fontFamily: '"Inter", sans-serif',
        display: "grid",
        gridTemplateColumns: "380px 1fr 380px",
        gap: 20,
        padding: "40px",
        backdropFilter: "blur(8px)",
      }}
    >
      {/* ── LEFT: Chat Panel ── */}
      <div style={{
        background: "rgba(255,255,255,0.70)",
        backdropFilter: "blur(24px)",
        borderRadius: 24,
        border: "1px solid rgba(255,255,255,0.6)",
        boxShadow: "0 24px 64px rgba(60,90,180,0.12)",
        display: "flex", flexDirection: "column",
        overflow: "hidden"
      }}>
        <div style={{ padding: "24px", borderBottom: "1px solid rgba(160,190,240,0.2)" }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: "#1a2035", marginBottom: 4 }}>Customer Support</h3>
          <p style={{ fontSize: 12, color: "#6b7894" }}>Real-time sentiment monitoring</p>
        </div>
        
        {/* Messages */}
        <div style={{ flex: 1, padding: 24, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ alignSelf: "flex-start", background: "rgba(240,244,255,0.8)", padding: "14px 18px", borderRadius: "16px 16px 16px 4px", fontSize: 13, color: "#2a3555", maxWidth: "85%", lineHeight: 1.5 }}>
            Hello! I am ShopAssist. How can I help you today?
          </div>
          {messages.map((m, i) => (
            <div key={i} style={{ 
              alignSelf: m.sender === 'user' ? "flex-end" : "flex-start", 
              background: m.sender === 'user' ? "linear-gradient(135deg, #5b80ff, #7b5fff)" : "rgba(240,244,255,0.8)", 
              color: m.sender === 'user' ? "#fff" : "#2a3555",
              padding: "14px 18px", 
              borderRadius: m.sender === 'user' ? "16px 16px 4px 16px" : "16px 16px 16px 4px", 
              fontSize: 13, 
              maxWidth: "85%",
              lineHeight: 1.5,
              boxShadow: m.sender === 'user' ? "0 8px 24px rgba(90, 120, 255, 0.25)" : "none"
            }}>
              {m.text}
            </div>
          ))}
          {isProcessing && (
            <div style={{ alignSelf: "flex-start", background: "rgba(240,244,255,0.8)", padding: "14px 18px", borderRadius: "16px 16px 16px 4px", fontSize: 13, color: "#2a3555", maxWidth: "85%", lineHeight: 1.5 }}>
              ...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div style={{ padding: 20, borderTop: "1px solid rgba(160,190,240,0.2)" }}>
          <div style={{
            display: "flex", gap: 10,
            background: "rgba(255,255,255,0.9)",
            borderRadius: 14,
            border: "1px solid rgba(160,190,240,0.4)",
            padding: "8px 12px",
            alignItems: "center",
          }}>
            <input
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Type a message..."
              disabled={isProcessing}
              style={{
                flex: 1, background: "none", border: "none",
                outline: "none", fontSize: 13, color: "#2a3555",
                fontFamily: "inherit",
              }}
            />
            <button onClick={handleSend} disabled={isProcessing} style={{
              width: 32, height: 32, borderRadius: "50%", border: "none",
              background: isProcessing ? "#a0bfee" : "linear-gradient(135deg, #5b80ff, #7b5fff)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: isProcessing ? "not-allowed" : "pointer",
              boxShadow: "0 4px 14px rgba(90,120,255,0.35)",
            }}>
              <span style={{ color: "#fff", fontSize: 14 }}>{isProcessing ? "..." : "↑"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Visual Data Flow Particles ── */}
      {dataFlows.map(flow => (
        <div key={flow.id} style={{
          position: "fixed",
          left: 420,
          bottom: 120,
          width: 6, height: 6, borderRadius: "50%",
          background: "#fff",
          boxShadow: "0 0 16px 6px rgba(120,160,255,0.6)",
          pointerEvents: "none",
          zIndex: 1000,
          animation: "evFlow 0.8s cubic-bezier(0.2, 0, 0.3, 1) forwards"
        }} />
      ))}

      {/* ── CENTER: Orb space ── */}
      <div style={{ position: "relative", pointerEvents: "none", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end" }}>
        <div style={{ textAlign: "center", marginBottom: 30 }}>
           <p style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.15em", color: "#8a96b0", textTransform: "uppercase" }}>
             Active Consciousness
           </p>
           <button 
             style={{ 
               pointerEvents: "auto", marginTop: 12, 
               background: "rgba(255,255,255,0.6)", border: "1px solid rgba(160,190,240,0.4)", 
               borderRadius: 20, padding: "8px 20px", fontSize: 11, fontWeight: 500, 
               color: "#4a567a", cursor: "pointer", backdropFilter: "blur(12px)",
               boxShadow: "0 4px 12px rgba(60,90,180,0.08)", transition: "all 0.2s"
             }} 
             onClick={onBack}
             onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.9)"; }}
             onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.6)"; }}
           >
             Disconnect
           </button>
        </div>
      </div>

      {/* ── RIGHT: Analytics & Emotion ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        
        {/* Radial Emotion Gauge */}
        <div style={{
          background: "rgba(255,255,255,0.70)",
          backdropFilter: "blur(24px)",
          borderRadius: 24,
          border: "1px solid rgba(255,255,255,0.6)",
          boxShadow: "0 24px 64px rgba(60,90,180,0.12)",
          padding: 32,
          display: "flex", flexDirection: "column", alignItems: "center"
        }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: "#4a567a", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 40 }}>Emotion Intelligence</h3>
          
          <div style={{ position: "relative", width: 180, height: 180 }}>
            {/* Background track */}
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "conic-gradient(from -135deg, rgba(200,210,230,0.3) 0deg, rgba(200,210,230,0.3) 270deg, transparent 270deg)" }} />
            
            {/* Active track based on emotion */}
            <div style={{ 
              position: "absolute", inset: 0, borderRadius: "50%", 
              background: `conic-gradient(from -135deg, ${emotionState === 'angry' ? '#ff4444' : emotionState === 'positive' ? '#44ff88' : '#88bbff'} 0deg, ${emotionState === 'angry' ? '#ff4444' : emotionState === 'positive' ? '#44ff88' : '#88bbff'} 270deg, transparent 270deg)`,
              opacity: 0.8,
              transition: "background 1s ease, filter 1s ease",
              filter: `drop-shadow(0 0 16px ${emotionState === 'angry' ? 'rgba(255,68,68,0.5)' : emotionState === 'positive' ? 'rgba(68,255,136,0.5)' : 'rgba(136,187,255,0.5)'})`
            }} />
            
            <div style={{ position: "absolute", inset: 12, borderRadius: "50%", background: "#f8f9fc" }} />
            
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
               <span style={{ fontSize: 24, fontWeight: 300, color: "#1a2035", textTransform: "capitalize" }}>{emotionState}</span>
               <span style={{ fontSize: 11, color: "#8a96b0", marginTop: 4 }}>Sentiment</span>
            </div>
          </div>
        </div>

        {/* AI Reasoning Stream */}
        <div style={{
          background: "rgba(255,255,255,0.70)",
          backdropFilter: "blur(24px)",
          borderRadius: 24,
          border: "1px solid rgba(255,255,255,0.6)",
          boxShadow: "0 24px 64px rgba(60,90,180,0.12)",
          padding: 24,
          flex: 1
        }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: "#4a567a", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 20 }}>Live Reasoning</h3>
          
          <div style={{ fontSize: 12, color: "#6b7894", fontFamily: "monospace", lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 12 }}>
            {lastResponse ? (
              <>
                <div style={{ color: emotionState === "angry" ? "#ff4444" : emotionState === "positive" ? "#22cc66" : "#6b7894" }}>
                  {`>`} Emotion: {lastResponse.emotion} ({lastResponse.emotion_confidence}%)
                </div>
                {lastResponse.escalation_flag && (
                  <div style={{ color: "#ff4444" }}>{`>`} ESCALATION TRIGGERED</div>
                )}
                {lastResponse.repeat_issue && (
                  <div style={{ color: "#ffaa00" }}>{`>`} Repeat issue detected ({lastResponse.repeat_issue_count}).</div>
                )}
                {lastResponse.escalation_summary && (
                  <div style={{ color: "#ff4444" }}>{`>`} Rec: {lastResponse.escalation_summary.recommendation}</div>
                )}
                <div>{`>`} Context evaluated.</div>
                <div>{`>`} Ready.</div>
              </>
            ) : (
              <>
                <div>{`>`} Waiting for user input...</div>
                <div>{`>`} Analyzing context window.</div>
                <div>{`>`} Ready.</div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   PAGE — STATE MACHINE + UI OVERLAY
───────────────────────────────────────────────────────────────────────────── */
export default function ExperimentalLandingPage() {
  const [coreState, setCoreState]     = useState<CoreState>("idle");
  const [emotionState, setEmotionState] = useState<EmotionState>("neutral");
  const [workspaceVisible, setWorkspaceVisible] = useState(false);

  const handleEnterHover  = useCallback(() => {
    if (coreState === "idle") setCoreState("hover");
  }, [coreState]);

  const handleEnterLeave  = useCallback(() => {
    if (coreState === "hover") setCoreState("idle");
  }, [coreState]);

  const handleEnterClick  = useCallback(() => {
    if (coreState === "entering" || workspaceVisible) return;
    setCoreState("entering");
  }, [coreState, workspaceVisible]);

  const handleTransitionComplete = useCallback(() => {
    // Small delay to hold the white flash, then reveal workspace
    setTimeout(() => {
      setCoreState("inside");
      setWorkspaceVisible(true);
    }, 400);
  }, []);

  const handleBack = useCallback(() => {
    setWorkspaceVisible(false);
    setCoreState("idle");
  }, []);

  const isEntering = coreState === "entering";

  return (
    <>
      <style>{CSS}</style>
      <style>{`@keyframes evUp { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }`}</style>

      <div className={`ev${isEntering ? " entering" : ""}`}>
        {/* Film grain */}
        <div className="ev-grain" aria-hidden="true" />

        {/* Full-viewport 3D canvas */}
        <div className="ev-canvas-layer" aria-hidden="true">
          <EnergyCoreScene
            coreState={coreState}
            emotionState={emotionState}
            onTransitionComplete={handleTransitionComplete}
          />
        </div>

        {/* CSS vignette overlay — renders over canvas, under all UI */}
        <div className="ev-vignette" aria-hidden="true" />
        <div className="ev-horizon"  aria-hidden="true" />

        {/* Entering flash overlay */}
        <div className="ev-enter-overlay" aria-hidden="true" />

        {/* Navigation */}
        <header className="ev-nav">
          <div className="ev-logo">
            <span className="ev-logo-orb" aria-hidden="true" />
            ShopAssist
          </div>

          <nav className="ev-nav-links" aria-label="Main navigation">
            {["Product", "How it works", "Integrations", "Pricing", "Resources"].map((link) => (
              <span key={link} className="ev-nav-link">{link}</span>
            ))}
          </nav>

          <button className="ev-nav-cta" type="button" onClick={handleEnterClick}>
            Login <span aria-hidden="true">↗</span>
          </button>
        </header>

        {/* Hero grid */}
        <section className="ev-hero" aria-label="Hero">

          {/* ── LEFT: editorial copy ── */}
          <div className="ev-left">
            <p className="ev-eyebrow">Customer support, reimagined.</p>

            <h1 className="ev-h1">
              Understand.<br />
              Respond.<br />
              <span className="ev-h1-accent">Resolve.</span>
            </h1>

            <p className="ev-desc">
              ShopAssist AI listens to every message, understands
              the emotion, and takes the right action —{" "}
              silently, instantly.
            </p>

            <div className="ev-ctas">
              {/* Primary CTA */}
              <button
                id="ev-enter-btn"
                className="ev-cta-primary"
                type="button"
                disabled={isEntering}
                onMouseEnter={handleEnterHover}
                onMouseLeave={handleEnterLeave}
                onClick={handleEnterClick}
                aria-label="Enter ShopAssist"
              >
                {isEntering ? "Entering…" : "Enter ShopAssist"}
                <span className="ev-cta-primary-arrow" aria-hidden="true">→</span>
              </button>

              {/* Secondary CTA */}
              <button className="ev-cta-secondary" type="button" aria-label="Watch how it works">
                <span className="ev-play-btn" aria-hidden="true">
                  {/* Play icon */}
                  <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
                    <path d="M1 1.5L11 7L1 12.5V1.5Z" fill="#4a567a" stroke="#4a567a" strokeWidth="1.2" strokeLinejoin="round" />
                  </svg>
                </span>
                Watch how it works
              </button>
            </div>

            {/* Scroll cue */}
            <div className="ev-scroll" aria-hidden="true">
              <div className="ev-scroll-track-container">
                <span className="ev-scroll-dot" />
                <span className="ev-scroll-track" />
              </div>
              <span style={{ marginBottom: "6px" }}>Scroll to explore</span>
            </div>
          </div>

          {/* Right side is the canvas — purely visual */}

          {/* Vertical side label */}
          <p className="ev-side-label" aria-hidden="true">AI that feels human</p>

        </section>

        {/* Workspace — assembles after transition */}
        <SupportDashboard visible={workspaceVisible} emotionState={emotionState} onEmotionChange={setEmotionState} onBack={handleBack} />
      </div>
    </>
  );
}
