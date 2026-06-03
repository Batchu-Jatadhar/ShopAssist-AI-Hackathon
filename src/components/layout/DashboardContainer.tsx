import { useState } from "react";
import ChatWindow from "../ui/ChatWindow";
import InsightPanel from "../ui/InsightPanel";
import { conversationService } from "@/src/services/conversationService";
import type { ChatResponse } from "@/src/types/conversation";
import { useToast } from "@/src/components/layout/ToastProvider";
import IncomingCallModal from "../ui/IncomingCallModal";
import { useEffect } from "react";

export default function DashboardContainer({ name }: { name: string }) {
  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const [messages, setMessages] = useState<{ id: string, text: string, sender: 'user' | 'ai' }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResponse, setLastResponse] = useState<ChatResponse | null>(null);
  const [showCallPopup, setShowCallPopup] = useState(false);
  const [hasEscalated, setHasEscalated] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (lastResponse?.escalation_flag && !hasEscalated) {
      setHasEscalated(true);
      setShowCallPopup(true);
    }
  }, [lastResponse, hasEscalated]);

  const handleSend = async (userMsg: string) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), text: userMsg, sender: 'user' }]);
    setIsProcessing(true);
    
    try {
      const data = await conversationService.sendMessage({
        session_id: sessionId,
        user_id: name,
        message: userMsg
      });
      
      setLastResponse(data);
      setMessages(prev => [...prev, { id: Date.now().toString() + "-ai", text: data.response, sender: 'ai' }]);
    } catch (err: unknown) {
      const msg = (err as {message?: string})?.message || "Error connecting to AI backend.";
      toast(msg, "error");
      setMessages(prev => [...prev, { id: Date.now().toString() + "-err", text: msg, sender: 'ai' }]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <ChatWindow 
        name={name} 
        messages={messages} 
        isProcessing={isProcessing} 
        onSend={handleSend} 
      />
      <InsightPanel 
        lastResponse={lastResponse} 
      />
      <IncomingCallModal 
        isOpen={showCallPopup}
        onClose={() => setShowCallPopup(false)}
      />
    </>
  );
}
