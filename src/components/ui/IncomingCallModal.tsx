import { motion, AnimatePresence } from "framer-motion";
import { PhoneCall, Phone, PhoneOff } from "lucide-react";
import { useState } from "react";

interface IncomingCallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function IncomingCallModal({ isOpen, onClose }: IncomingCallModalProps) {
  const [status, setStatus] = useState<"ringing" | "connected">("ringing");

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm"
        >
          <motion.div 
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            className="w-[340px] rounded-3xl bg-white/90 backdrop-blur-xl border border-white p-6 shadow-2xl overflow-hidden relative"
          >
            {/* Background animated rings */}
            {status === "ringing" && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                <motion.div animate={{ scale: [1, 2], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 1.5 }} className="absolute w-24 h-24 rounded-full border-4 border-rose-500" />
                <motion.div animate={{ scale: [1, 2.5], opacity: [0.5, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.3 }} className="absolute w-24 h-24 rounded-full border-4 border-rose-500" />
              </div>
            )}

            <div className="flex flex-col items-center justify-center relative z-10">
              <div className="w-20 h-20 rounded-full bg-slate-100 border-4 border-white shadow-lg overflow-hidden mb-4">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=SeniorAgent`} alt="Agent" className="w-full h-full object-cover" />
              </div>

              <h3 className="text-lg font-bold text-slate-800">
                {status === "ringing" ? "Incoming Escalation Call" : "Call Connected"}
              </h3>
              <p className="text-sm text-slate-500 font-medium mb-1">Senior Support Agent</p>
              
              <div className="text-xs font-semibold px-2.5 py-1 bg-rose-100 text-rose-600 rounded-full mb-6">
                Reason: Repeat Issue (3+ times)
              </div>

              <div className="flex items-center gap-6">
                {status === "ringing" && (
                  <motion.button 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setStatus("connected")}
                    className="w-14 h-14 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white"
                  >
                    <Phone className="w-6 h-6 fill-current" />
                  </motion.button>
                )}
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onClose}
                  className="w-14 h-14 rounded-full bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/30 text-white"
                >
                  <PhoneOff className="w-6 h-6 fill-current" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
