import { useEffect, useRef, useState } from 'react';
import { Bot, Send, User as UserIcon, Loader2 } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import { PageHeader } from '../../components/ui/index.js';

const SUGGESTIONS = [
  'Which subjects have attendance below 75%?',
  'How many lectures can I miss?',
  'How many lectures should I attend to reach 75%?',
  'What is the status of my complaint?',
  'What are the latest announcements?',
];

export default function Assistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiOn, setAiOn] = useState(false);
  const end = useRef(null);

  useEffect(() => {
    api.get('/ai/chat/history').then(({ data }) => { setMessages(data.data.map((m) => ({ role: m.role, content: m.content }))); setAiOn(data.aiEnabled); }).catch(() => {});
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (message.length < 2 || busy) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setBusy(true);
    try {
      const { data } = await api.post('/ai/chat', { message });
      setMessages((m) => [...m, { role: 'assistant', content: data.data.reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: `Sorry, I could not answer that. ${errMsg(e)}`, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="AI Campus Assistant" subtitle={aiOn ? 'Answers come from your own records, phrased by AI' : 'Answers come straight from your own attendance, complaint and announcement records'} />
      <div className="card flex h-[calc(100vh-15rem)] min-h-[420px] flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!messages.length && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-white"><Bot size={24} /></span>
              <p className="font-medium">Ask me about your campus life</p>
              <p className="mt-1 max-w-sm text-sm text-ink-soft">I can only see your own records.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">{SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-line bg-white px-3 py-1.5 text-xs text-ink-soft hover:bg-canvas">{s}</button>)}</div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${m.role === 'user' ? 'bg-gray-100 text-ink' : 'bg-navy text-white'}`}>{m.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}</span>
              <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'bg-navy text-white' : m.error ? 'bg-danger-soft text-danger' : 'bg-canvas text-ink'}`}>{m.content}</div>
            </div>
          ))}
          {busy && <div className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 size={16} className="animate-spin" />Thinking...</div>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2 border-t border-line p-3">
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder="e.g. What is my attendance in Java?" aria-label="Message" className="input" />
          <button className="btn-primary shrink-0" disabled={busy || input.trim().length < 2} aria-label="Send"><Send size={16} /></button>
        </form>
      </div>
    </div>
  );
}
