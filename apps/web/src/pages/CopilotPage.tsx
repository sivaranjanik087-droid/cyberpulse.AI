import React, { useState, useRef, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { MessageSquare, Send, Bot, User, Sparkles, Shield, Zap, AlertTriangle, Target, Clock } from 'lucide-react';

const SUGGESTIONS = [
  { icon: AlertTriangle, text: 'What are the most critical incidents?', color: 'text-red-400' },
  { icon: Target, text: 'Why is USER-104 a high risk?', color: 'text-orange-400' },
  { icon: Clock, text: 'Show me the attack timeline', color: 'text-cyan-400' },
  { icon: Shield, text: 'What response actions were taken?', color: 'text-green-400' },
  { icon: Zap, text: 'Give me a full system status', color: 'text-yellow-400' },
];

export default function CopilotPage() {
  const { token } = useAuth();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const ask = async (q?: string) => {
    const text = q || question.trim();
    if (!text || !token || loading) return;
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setQuestion('');
    setLoading(true);
    try {
      api.setTokens(token, '');
      const res = await api.post<{ answer: string }>('/copilot/query', { question: text });
      setMessages(prev => [...prev, { role: 'assistant', content: res.answer }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Failed to get response. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col max-w-4xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-cyber-accent/10 border border-cyber-accent/20">
          <Sparkles className="w-5 h-5 text-cyber-accent" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-cyber-text">AI Security Copilot</h2>
          <p className="text-xs text-cyber-muted/60">Context-aware security analysis powered by behavioral AI</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-cyber-accent/10 rounded-full blur-2xl" />
              <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-cyber-accent/20 to-cyan-500/10 border border-cyber-accent/30 flex items-center justify-center">
                <Bot className="w-8 h-8 text-cyber-accent" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-cyber-text mb-1">Ask me anything</h3>
            <p className="text-sm text-cyber-muted/60 mb-6 max-w-sm">
              I can analyze incidents, assess risk, explain threat patterns, and recommend response actions.
            </p>
            <div className="grid gap-2 w-full max-w-md">
              {SUGGESTIONS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <button key={i} onClick={() => ask(s.text)}
                    className="flex items-center gap-3 p-3 text-left bg-cyber-card/50 border border-cyber-border/30 rounded-xl hover:border-cyber-accent/30 hover:bg-cyber-card transition-all text-sm group">
                    <Icon className={`w-4 h-4 ${s.color} flex-shrink-0 group-hover:scale-110 transition-transform`} />
                    <span className="text-cyber-muted group-hover:text-cyber-text transition-colors">{s.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}>
            {m.role === 'assistant' && (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyber-accent to-cyan-500 flex items-center justify-center flex-shrink-0 mt-1">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              m.role === 'user'
                ? 'bg-gradient-to-r from-cyber-accent/20 to-cyan-500/10 border border-cyber-accent/20 text-cyber-text rounded-br-md'
                : 'bg-cyber-card border border-cyber-border/30 text-cyber-text/90 rounded-bl-md'
            }`}>
              <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
            </div>
            {m.role === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-cyber-card border border-cyber-border/50 flex items-center justify-center flex-shrink-0 mt-1">
                <User className="w-4 h-4 text-cyber-muted" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 animate-fade-in">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyber-accent to-cyan-500 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-cyber-card border border-cyber-border/30 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-cyber-accent/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-cyber-accent/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-cyber-accent/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs text-cyber-muted/50">Analyzing...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-3 p-4 glass rounded-2xl">
        <input
          className="flex-1 bg-transparent border-none focus:outline-none text-sm text-cyber-text placeholder-cyber-muted/40"
          placeholder="Ask about your security posture..."
          value={question}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && ask()}
          disabled={loading}
        />
        <button onClick={() => ask()} disabled={loading || !question.trim()}
          className="p-2.5 rounded-xl bg-gradient-to-r from-cyber-accent to-cyan-400 text-white hover:shadow-lg hover:shadow-cyber-accent/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
