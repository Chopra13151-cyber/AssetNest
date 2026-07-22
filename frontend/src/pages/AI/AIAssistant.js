import React, { useState, useRef, useEffect } from 'react';
import Layout from '../../components/Layout/Layout';
import api from '../../utils/api';

const SUGGESTIONS = [
  'How many spare laptops do we have in Delhi?',
  'Which assets have warranties expiring this month?',
  'How many total iPads does SBSI have?',
  'Which city has the most assets?',
  'How many assets are currently in use vs spare?',
  'List all faulty devices',
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: "Hi! I'm AssetNest AI, connected to your live asset database. Ask me anything about SBSI's IT assets — inventory counts, warranty status, city-wise distribution, and more." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (question) => {
    const q = question || input.trim();
    if (!q || loading) return;
    setInput('');
    setMessages(m => [...m, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await api.post('/ai/ask', { question: q });
      setMessages(m => [...m, { role: 'ai', text: res.data.answer }]);
    } catch (err) {
      setMessages(m => [...m, { role: 'ai', text: 'Sorry, I encountered an error. Please check your Gemini API key in the .env file.' }]);
    } finally { setLoading(false); }
  };

  return (
    <Layout title="AI Assistant" subtitle="Ask anything about your asset inventory in plain English">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, height: 'calc(100vh - 180px)' }}>
        {/* Chat */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, background: 'linear-gradient(135deg, #6c5ce7, #e94560)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>✦</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>AssetNest AI</div>
              <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 600 }}>● Connected to live database</div>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexDirection: m.role === 'user' ? 'row-reverse' : 'row' }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: m.role === 'user' ? 'var(--accent)' : 'linear-gradient(135deg, #6c5ce7, #e94560)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#fff', flex: 'none' }}>
                  {m.role === 'user' ? '👤' : '✦'}
                </div>
                <div className={`chat-bubble ${m.role}`} style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#6c5ce7,#e94560)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#fff' }}>✦</div>
                <div className="chat-bubble ai" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <div className="spinner" style={{ width: 14, height: 14 }} /> Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div style={{ padding: '14px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
            <input
              style={{ flex: 1, padding: '11px 16px', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)', fontFamily: 'DM Sans, sans-serif', fontSize: 14, outline: 'none' }}
              placeholder="Ask about assets, warranties, cities..."
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              onFocus={e => e.target.style.borderColor = 'var(--accent)'}
              onBlur={e => e.target.style.borderColor = 'var(--border)'}
              disabled={loading}
            />
            <button className="btn btn-primary" onClick={() => send()} disabled={loading || !input.trim()}>Send</button>
          </div>
        </div>

        {/* Suggestions panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card">
            <h3 style={{ fontSize: 14, marginBottom: 14 }}>💡 Try asking</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} onClick={() => send(s)} style={{ textAlign: 'left', padding: '10px 12px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.5, transition: 'all .15s' }}
                  onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'var(--accent-soft)'; }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'var(--surface-2)'; }}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ background: 'var(--primary)', border: 'none' }}>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>
              Powered by <strong style={{ color: 'rgba(255,255,255,0.8)' }}>Google Gemini 1.5 Flash</strong> — Free tier, connected to your live MySQL database.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
