import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, Mic } from "lucide-react";
import { useToast } from "@/src/components/layout/ToastProvider";

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
}

interface ChatWindowProps {
  name: string;
  messages: Message[];
  isProcessing: boolean;
  onSend: (msg: string) => void;
}

export default function ChatWindow({ name, messages, isProcessing, onSend }: ChatWindowProps) {
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const handleSend = () => {
    if (!inputText.trim() || isProcessing) return;
    onSend(inputText);
    setInputText("");
  };

  const handleVoice = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast("Voice input is not supported in this browser.", "error");
      return;
    }

    setIsListening(true);
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    
    let finalTranscript = "";

    recognition.onresult = (event: any) => {
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + " ";
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      
      // We overwrite the entire input with what's processed so far in this session
      // For a more robust solution, we'd append to existing text, but this is cleaner for demo
      setInputText((prev) => {
        // Just append the new final + interim to whatever was there BEFORE we started recording
        // Actually, simpler: just set it to the new transcript string.
        return (finalTranscript + interimTranscript).trimStart();
      });
    };
    
    recognition.onerror = (event: any) => {
      if (event.error !== 'no-speech') {
        toast("Voice input stopped: " + event.error, "error");
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  return (
    <div className="flex h-full flex-1 flex-col rounded-[2rem] border border-white/80 bg-white/60 shadow-[0_40px_100px_rgba(40,52,83,0.06),inset_0_1px_0_rgba(255,255,255,1)] backdrop-blur-2xl overflow-hidden">
      
      {/* Header */}
      <div className="border-b border-white/40 bg-white/40 px-8 py-6 backdrop-blur-md flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Welcome back, {name}!</h2>
          <p className="text-xs font-medium text-slate-500 mt-1">How can our AI assist you today?</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border border-emerald-100">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          System Online
        </div>
      </div>
      
      {/* Chat Area */}
      <div className="flex-1 space-y-6 overflow-y-auto px-8 py-8 scroll-smooth">
        
        {/* Intro Message */}
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center text-white shrink-0 mt-1 shadow-md">
            <Bot className="w-4 h-4" />
          </div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[75%] rounded-2xl rounded-tl-sm bg-white border border-white/60 px-5 py-3.5 text-sm text-slate-600 shadow-[0_10px_30px_rgba(40,52,83,0.04)] leading-relaxed">
            Hi! I'm ShopAssist AI. I can help you instantly with orders, deliveries, returns, and payments. What's on your mind?
          </motion.div>
        </div>
        
        {messages.map((m, i) => (
          <div key={m.id || i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start items-start gap-3'}`}>
            {m.sender === 'ai' && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center text-white shrink-0 mt-1 shadow-md">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.98 }} 
              animate={{ opacity: 1, y: 0, scale: 1 }} 
              className={`max-w-[75%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
                m.sender === 'user' 
                  ? "rounded-tr-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_8px_20px_rgb(124,106,247,0.25)]" 
                  : "rounded-tl-sm bg-white border border-white/60 text-slate-600 shadow-[0_10px_30px_rgba(40,52,83,0.04)]"
              }`}
            >
              {m.text}
            </motion.div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center text-white shrink-0 shadow-md">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex gap-1.5 px-4 py-4 rounded-2xl rounded-tl-sm bg-white border border-white/60 shadow-[0_10px_30px_rgba(40,52,83,0.04)]">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-300 animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-slate-300 animate-bounce [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 rounded-full bg-slate-300 animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-white/40 bg-white/30 p-6 backdrop-blur-md">
        <div className="relative flex items-center">
          <input 
            className="h-14 flex-1 rounded-2xl border border-white/80 bg-white/60 pl-5 pr-[100px] text-sm text-slate-800 placeholder-slate-400 shadow-inner outline-none focus:bg-white/90 focus:ring-4 focus:ring-violet-500/10 focus:border-violet-300 transition-all" 
            placeholder={isListening ? "Listening..." : "Type your message..."}
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            disabled={isProcessing}
            autoFocus
          />
          <div className="absolute right-2 flex items-center gap-2">
            <button 
              onClick={handleVoice}
              disabled={isProcessing}
              className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-md transition-all ${
                isListening 
                  ? "bg-rose-500 text-white animate-pulse" 
                  : "bg-white text-slate-400 hover:text-violet-600 hover:bg-slate-50 border border-slate-100"
              }`}
              title="Voice Input"
            >
              <Mic className="w-4 h-4" />
            </button>
            <button 
              onClick={handleSend}
              disabled={isProcessing}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>
        <div className="mt-3 text-center text-[10px] font-medium text-slate-400 uppercase tracking-widest">
          ShopAssist AI can make mistakes. Please verify important info.
        </div>
      </div>
    </div>
  );
}
