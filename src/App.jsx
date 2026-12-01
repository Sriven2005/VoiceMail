import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Bell, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, Headphones, Inbox, Mail, Mic, MoreHorizontal, PenLine, Plus, Search, Send, Settings2, Sparkles, Star, Volume2, X } from 'lucide-react';
import { emailPreview, emailsMatchingSenderContext, normalizeEmailText, relevantEmailsForCommand, searchTermsForCommand, senderEmailsForCommand } from './emailSearch.js';

const initialEmails = [
  { id: 1, name: 'Maya Chen', email: 'maya.chen@northstar.design', subject: 'The design review is ready', preview: 'I pulled together the latest screens for the Atlas project. Would love your eyes on the onboarding flow before Thursday.', body: 'Hi Alex,\n\nI pulled together the latest screens for the Atlas project. Would love your eyes on the onboarding flow before Thursday. The prototype is updated with the new navigation and accessibility pass.\n\nCould you leave any notes in the Figma file by end of day Wednesday? Happy to walk you through it if that is easier.\n\nThanks,\nMaya', time: '9:41 AM', date: 'Today', color: 'lavender', initials: 'MC', unread: true, starred: true, category: 'Work' },
  { id: 2, name: 'Prof. Elena Rivera', email: 'erivera@westbridge.edu', subject: 'A few notes on your thesis proposal', preview: 'Your research question is taking shape nicely. I’ve left comments on the methodology section…', body: 'Hello Alex,\n\nYour research question is taking shape nicely. I’ve left comments on the methodology section of your thesis proposal. Please take a look when you have a chance.\n\nLet’s meet during office hours next week to talk through your sources. Tuesday at 2 PM works well for me.\n\nBest,\nElena Rivera\nProfessor of Sociology', time: '8:22 AM', date: 'Today', color: 'peach', initials: 'ER', unread: true, starred: false, category: 'School' },
  { id: 3, name: 'Jordan Lee', email: 'jordan.lee@meridianlabs.com', subject: 'Your interview with Meridian Labs', preview: 'We’d love to invite you to a final conversation with our product team. Are you available next Friday?', body: 'Hi Alex,\n\nGreat news — we’d love to invite you to a final conversation with our product team at Meridian Labs. The conversation will be 45 minutes with two members of the team.\n\nAre you available next Friday? If so, send over a couple of times that work for you and I’ll get it on the calendar.\n\nLooking forward to it,\nJordan Lee\nTalent Partner, Meridian Labs', time: 'Yesterday', date: 'Yesterday', color: 'mint', initials: 'JL', unread: true, starred: true, category: 'Work' },
  { id: 4, name: 'Notion', email: 'team@updates.notion.so', subject: 'Your weekly workspace digest', preview: 'Here’s what changed across your teamspaces this week, including 4 new pages and 2 mentions.', body: 'Your workspace had a busy week. There are 4 new pages, 2 mentions, and 3 updates to projects you follow.\n\nYour most active page: Product launch checklist\nNew mention: Alex in Research notes\n\nOpen Notion to catch up with your team.', time: 'Yesterday', date: 'Yesterday', color: 'ink', initials: 'N', unread: false, starred: false, category: 'Updates' },
  { id: 5, name: 'Sam Patel', email: 'sam.patel@northstar.design', subject: 'Coffee next week?', preview: 'I’ll be in your neighborhood Tuesday and thought it’d be nice to catch up. My treat!', body: 'Hey Alex,\n\nI’ll be in your neighborhood Tuesday and thought it’d be nice to catch up. My treat! There’s a new place on 4th that I’ve been meaning to try.\n\nLet me know if you’re free around noon.\n\nSam', time: 'Mon', date: 'Monday', color: 'blue', initials: 'SP', unread: false, starred: false, category: 'Personal' },
  { id: 6, name: 'Ava Williams', email: 'ava@brightpath.org', subject: 'Volunteer orientation details', preview: 'Thanks for signing up! Orientation is Saturday at 10 AM at the community center.', body: 'Hi Alex,\n\nThanks for signing up to volunteer with BrightPath! Orientation is Saturday at 10 AM at the community center, 18 Oak Street. Please bring a photo ID and wear comfortable shoes.\n\nWe’re excited to meet you!\n\nAva Williams\nVolunteer Coordinator', time: 'Mon', date: 'Monday', color: 'rose', initials: 'AW', unread: false, starred: false, category: 'Community' },
  { id: 7, name: 'Studio Supply', email: 'orders@studiosupply.co', subject: 'Your order is on its way', preview: 'Order #SS-29481 has shipped. Your new sketchbook should arrive by Friday.', body: 'Good news — your order #SS-29481 has shipped. Your package is on its way and should arrive by Friday.\n\nTrack your delivery from your account dashboard.\n\nThanks for shopping with Studio Supply.', time: 'Sun', date: 'Sunday', color: 'yellow', initials: 'S', unread: false, starred: false, category: 'Receipts' },
  { id: 8, name: 'Mom', email: 'linda.morgan@email.com', subject: 'Sunday dinner 🍲', preview: 'I’m making the lemon chicken you like. Bring a friend if you’d like!', body: 'Hi sweetheart,\n\nI’m making the lemon chicken you like for Sunday dinner. We’ll eat around 6. Bring a friend if you’d like!\n\nLove you,\nMom', time: 'Sat', date: 'Saturday', color: 'coral', initials: 'LM', unread: false, starred: false, category: 'Personal' },
];

const starterMessages = [
  { role: 'assistant', text: 'Good morning, Alex. Your inbox is looking manageable. What can I help you with?', time: '9:42 AM', kind: 'welcome' },
  { role: 'assistant', text: 'Try asking me to read your latest emails, find an interview invitation email, or draft a reply.', time: '9:42 AM', kind: 'hint' },
];
const suggestions = ['Read my latest emails', 'Summarize unread', 'Find my interview invitation email'];

function App() {
  const [emails, setEmails] = useState(initialEmails);
  const [selectedId, setSelectedId] = useState(1);
  const [messages, setMessages] = useState(starterMessages);
  const [query, setQuery] = useState('');
  const [command, setCommand] = useState('');
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState('');
  const [draft, setDraft] = useState(null);
  const [confirmSend, setConfirmSend] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All mail');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const recRef = useRef(null);
  const recognitionConstructorRef = useRef(null);
  const recognitionSessionRef = useRef(0);
  const recognitionStateRef = useRef('idle');
  const speechGenerationRef = useRef(0);
  const commandGenerationRef = useRef(0);
  const commandTimerRef = useRef(null);
  const commandRunner = useRef(null);
  const chatEnd = useRef(null);
  const selected = emails.find(e => e.id === selectedId) || emails[0];

  const visibleEmails = useMemo(() => {
    let items = [...emails];
    if (activeFilter === 'Starred') items = items.filter(e => e.starred);
    if (activeFilter === 'Unread') items = items.filter(e => e.unread);
    const q = query.trim().toLowerCase();
    if (q) items = items.filter(e => `${e.name} ${e.email} ${e.subject} ${e.preview} ${e.category}`.toLowerCase().includes(q));
    return items;
  }, [emails, query, activeFilter]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, processing]);
  useEffect(() => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionConstructorRef.current = Recognition || null;
    setSpeechSupported(Boolean(Recognition));
    return () => {
      recognitionSessionRef.current += 1;
      recognitionStateRef.current = 'idle';
      const rec = recRef.current;
      recRef.current = null;
      if (rec) {
        rec.onresult = null; rec.onerror = null; rec.onend = null;
        try { rec.abort(); } catch { /* Recognition may already have ended. */ }
      }
      commandGenerationRef.current += 1;
      window.clearTimeout(commandTimerRef.current);
      speechGenerationRef.current += 1;
      try { window.speechSynthesis?.cancel(); } catch { /* Browser speech may already be unavailable. */ }
    };
  }, []);

  function showToast(text) { setToast(text); window.setTimeout(() => setToast(''), 3600); }
  function cancelAssistantSpeech() {
    speechGenerationRef.current += 1;
    try { window.speechSynthesis?.cancel(); } catch { /* Speech synthesis may be unavailable. */ }
    setSpeaking(false);
  }
  function cancelPendingCommand() {
    commandGenerationRef.current += 1;
    window.clearTimeout(commandTimerRef.current);
    commandTimerRef.current = null;
    setProcessing(false);
  }
  function say(text) {
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function' || recognitionStateRef.current !== 'idle') return;
    const generation = ++speechGenerationRef.current;
    try { window.speechSynthesis.cancel(); } catch { /* Clear any previous utterance where supported. */ }
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.rate = 1.03;
    utterance.onstart = () => { if (generation === speechGenerationRef.current) setSpeaking(true); };
    utterance.onend = () => { if (generation === speechGenerationRef.current) setSpeaking(false); };
    utterance.onerror = () => { if (generation === speechGenerationRef.current) setSpeaking(false); };
    try { window.speechSynthesis.speak(utterance); }
    catch { if (generation === speechGenerationRef.current) setSpeaking(false); }
  }
  function addAssistant(text, opts = {}) {
    setMessages(m => [...m, { role: 'assistant', text, time: new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date()), ...opts }]);
    if (opts.speak !== false) say(text);
  }
  function addUser(text) { setMessages(m => [...m, { role: 'user', text, time: new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date()) }]); }
  function chooseEmail(email) { setSelectedId(email.id); setEmails(list => list.map(e => e.id === email.id ? { ...e, unread: false } : e)); }
  function startDraft({ to = '', subject = '', body = '', mode = 'new', sourceId = null } = {}) {
    setDraft({ to, subject, body, mode, sourceId }); setConfirmSend(false);
  }
  function runCommand(raw) {
    const text = (raw || '').trim();
    if (!text) { showToast('Type a command or tap the microphone to speak.'); return; }
    cancelPendingCommand();
    const generation = commandGenerationRef.current;
    setCommand(''); addUser(text); setProcessing(true);
    commandTimerRef.current = window.setTimeout(() => {
      if (generation !== commandGenerationRef.current) return;
      commandTimerRef.current = null;
      const t = normalizeEmailText(text);
      const senderMatches = senderEmailsForCommand(text, emails);
      const scopedSenderMatches = emailsMatchingSenderContext(text, senderMatches);
      const summarizeIntent = /\b(summarize|summarise|summary)\b/.test(t);
      const readIntent = /\b(read|open)\b/.test(t);
      const findIntent = /\b(find|search|look for|show)\b/.test(t);
      const whatWasSentIntent = /\bwhat\b.*\b(send|sent)\b/.test(t);
      const unreadIntent = /\bunread\b/.test(t);
      const latestIntent = /\b(latest|recent|newest|last)\b/.test(t);

      const describeMatches = (matches, label = 'matching') => {
        if (!matches.length) return;
        chooseEmail(matches[0]);
        const visible = matches.slice(0, 3).map(email => `“${email.subject}” — ${emailPreview(email).replace(/[.!?…]+$/g, '')}`).join('; ');
        const additional = matches.length > 3 ? ` There are ${matches.length - 3} more; the newest match is open.` : '';
        const sender = new Set(matches.map(email => email.name)).size === 1 ? ` from ${matches[0].name}` : '';
        const description = label === 'email' ? 'email' : `${label} email`;
        addAssistant(`I found ${matches.length} ${description}${matches.length === 1 ? '' : 's'}${sender}. ${visible}.${additional}`);
      };

      if (/^(hi|hello|hey)(\s|$)/.test(t)) {
        addAssistant('Hi there! I can read, search, summarize, and help draft emails.');
      } else if (summarizeIntent && senderMatches.length) {
        const matches = unreadIntent ? scopedSenderMatches.filter(email => email.unread) : scopedSenderMatches;
        if (!matches.length && unreadIntent) addAssistant(`I found ${senderMatches.length} email${senderMatches.length === 1 ? '' : 's'} from ${senderMatches[0].name}, but none match those details and are unread.`);
        else if (!matches.length) addAssistant(`I found messages from ${senderMatches[0].name}, but none match that subject or topic.`);
        else describeMatches(matches, unreadIntent ? 'unread' : 'matching');
      } else if ((readIntent || whatWasSentIntent) && senderMatches.length) {
        const latest = scopedSenderMatches[0];
        if (!latest) {
          addAssistant(`I found messages from ${senderMatches[0].name}, but none match that subject or topic.`);
          setProcessing(false);
          return;
        }
        chooseEmail(latest);
        if (readIntent && latestIntent) {
          addAssistant(`Here is ${latest.name}’s latest email, “${latest.subject}”. ${latest.body || latest.preview}`);
        } else {
          describeMatches(scopedSenderMatches, 'email');
        }
      } else if (summarizeIntent && unreadIntent) {
        const unread = emails.filter(email => email.unread);
        if (!unread.length) addAssistant('You’re all caught up — there are no unread emails.');
        else addAssistant(`You have ${unread.length} unread emails. ${unread.map(email => `${email.name}: ${email.subject}`).join('; ')}.`);
      } else if (summarizeIntent) {
        const matches = relevantEmailsForCommand(text, emails);
        if (matches.length) describeMatches(matches, 'matching');
        else addAssistant('I couldn’t find an email that matches those details. Try a sender name, email address, or subject phrase.');
      } else if (readIntent && latestIntent && !searchTermsForCommand(text).length) {
        const latest = emails.slice(0, 3);
        if (latest[0]) chooseEmail(latest[0]);
        const readout = latest.slice(0, 2).map((email, index) => `Email ${index + 1}, from ${email.name}. Subject: ${email.subject}. ${email.body || email.preview}`).join(' Next email. ');
        addAssistant(`Here are your two latest emails. ${readout} I’ve opened the newest one for you.`);
      } else if (findIntent || readIntent || whatWasSentIntent) {
        let matches = senderMatches.length ? scopedSenderMatches : relevantEmailsForCommand(text, emails);
        if (!matches.length && /\b(professor|prof)\b/.test(t)) matches = emails.filter(email => /\b(prof|professor)\b/i.test(email.name) || email.category === 'School');
        if (matches.length) {
          if (readIntent) {
            const email = matches[0];
            chooseEmail(email);
            addAssistant(`Here is the email from ${email.name}, “${email.subject}”. ${email.body || email.preview}`);
          } else describeMatches(matches, 'matching');
        } else addAssistant(`I couldn’t find an email matching “${text}”. Try a sender name or a subject phrase.`);
      } else if (/(draft|write|compose|send).*(email|message)|email.*(request|asking|ask).*(extension|more time)/.test(t)) {
        const isExtension = /extension|more time|deadline/.test(t);
        const to = /professor|prof|teacher|instructor/.test(t) ? 'Prof. Elena Rivera <erivera@westbridge.edu>' : '';
        const subject = isExtension ? 'Request for an extension' : '';
        const body = isExtension ? 'Dear Professor Rivera,\n\nI’m writing to ask if it would be possible to receive a short extension on the upcoming deadline. I want to make sure I can give the work the attention it deserves.\n\nWould an extension be possible? I’m happy to discuss a revised date that works for you.\n\nThank you for your understanding,\nAlex' : '';
        startDraft({ to, subject, body });
        addAssistant(isExtension ? 'I started an extension request addressed to Professor Rivera. You can edit the recipient, subject, and message in the draft panel.' : 'I opened a new email draft for you. Tell me who it’s for and what you’d like to say, or write directly in the draft panel.');
      } else if (/(reply|respond).*(say|with|that|i am|i'm|available)|available.*friday/.test(t)) {
        const ctx = emails.find(email => email.id === selectedId) || emails[0];
        const friday = /friday/.test(t) ? 'Friday' : 'the requested time';
        const body = `Hi ${ctx?.name.split(' ')[0] || 'there'},\n\nThanks for reaching out. I’m available on ${friday}. Please let me know what time works best for your team.\n\nBest,\nAlex`;
        startDraft({ to: ctx ? `${ctx.name} <${ctx.email}>` : '', subject: ctx ? `Re: ${ctx.subject}` : 'Re: ', body, mode: 'reply', sourceId: ctx?.id });
        addAssistant(`I drafted a reply to ${ctx?.name || 'your selected contact'} saying you’re available on ${friday}. Review and edit it in the draft panel.`);
      } else if (/help|what can you do/.test(t)) {
        addAssistant('I can read your latest emails, summarize unread mail, search by sender or topic, and draft new emails or replies. Try “Find my interview email”.');
      } else addAssistant(`I’m not sure what you’d like me to do with “${text}”. Try “Read my latest emails”, “Summarize my unread emails”, or “Draft an email requesting an extension”.`);
      setProcessing(false);
    }, 620);
  }
  commandRunner.current = runCommand;
  function stopRecognition() {
    const rec = recRef.current;
    if (!rec) { recognitionStateRef.current = 'idle'; setListening(false); return; }
    if (recognitionStateRef.current === 'stopping') return;
    recognitionStateRef.current = 'stopping';
    setListening(false);
    try { rec.stop(); }
    catch { try { rec.abort(); } catch { /* The recognition session already ended. */ } }
  }
  function toggleListening() {
    if (recognitionStateRef.current === 'listening' || recognitionStateRef.current === 'starting') {
      stopRecognition();
      return;
    }
    if (recognitionStateRef.current === 'stopping') return;

    // Cancel speech and any not-yet-delivered assistant response before starting the mic.
    cancelAssistantSpeech();
    cancelPendingCommand();
    const Recognition = recognitionConstructorRef.current;
    if (!Recognition) {
      setListening(false);
      showToast('Speech recognition isn’t supported in this browser. You can type a command instead.');
      return;
    }

    const rec = new Recognition();
    const session = ++recognitionSessionRef.current;
    const isCurrentSession = () => session === recognitionSessionRef.current && recRef.current === rec;
    let submitted = false;
    rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = false;
    rec.onstart = () => {
      if (!isCurrentSession()) return;
      if (recognitionStateRef.current === 'starting') {
        recognitionStateRef.current = 'listening';
        setListening(true);
      } else if (recognitionStateRef.current === 'stopping') {
        try { rec.stop(); } catch { /* It may have stopped before onstart arrived. */ }
      }
    };
    rec.onresult = (event) => {
      if (!isCurrentSession() || submitted) return;
      const finalParts = [];
      const interimParts = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalParts.push(transcript);
        else interimParts.push(transcript);
      }
      const finalTranscript = finalParts.join(' ').trim();
      if (finalTranscript) {
        submitted = true;
        setCommand('');
        commandRunner.current?.(finalTranscript);
        try { rec.stop(); } catch { /* Recognition may already be ending. */ }
      } else if (interimParts.length) setCommand(interimParts.join(' ').trim());
    };
    rec.onerror = (event) => {
      if (!isCurrentSession()) return;
      recognitionStateRef.current = 'idle';
      recRef.current = null;
      setListening(false);
      if (event.error !== 'aborted') showToast(event.error === 'not-allowed' ? 'Microphone access is blocked. Allow it in your browser settings.' : 'I didn’t catch that. Try speaking again or type a command.');
      rec.onresult = null; rec.onend = null;
      try { rec.abort(); } catch { /* The failed recognition session is already closed. */ }
    };
    rec.onend = () => {
      if (!isCurrentSession()) return;
      recognitionStateRef.current = 'idle';
      recRef.current = null;
      setListening(false);
      rec.onresult = null; rec.onerror = null; rec.onend = null;
    };
    recRef.current = rec;
    recognitionStateRef.current = 'starting';
    setCommand('');
    setListening(false);
    try { rec.start(); }
    catch {
      if (isCurrentSession()) {
        recRef.current = null;
        recognitionStateRef.current = 'idle';
      }
      setListening(false);
      showToast('The microphone could not start. Check browser permission and try again.');
      rec.onresult = null; rec.onerror = null; rec.onend = null;
    }
  }
  function sendDraft() {
    if (!draft) return;
    if (!draft.to.trim()) { showToast('Add a recipient before sending.'); setConfirmSend(false); return; }
    setConfirmSend(false);
    addAssistant(`Your email to ${draft.to.split('<')[0].trim()} has been sent. (This is a demo — no email was actually sent.)`);
    setDraft(null); showToast('Demo email sent');
  }
  const formatBody = (body) => body.split('\n').map((line, i) => <React.Fragment key={i}>{line || <br />}{line && <br />}</React.Fragment>);

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><AudioLines size={19} strokeWidth={2.4} /></div><span>voicemail</span><span className="brand-dot">.</span></div>
      <div className="account-switch"><div className="account-avatar">A</div><div className="account-info"><strong>Alex Morgan</strong><span>Personal workspace</span></div><ChevronDown size={15} /></div>
      <button className="compose-button" onClick={() => startDraft()}><Plus size={17} /> Compose email <span>⌘ K</span></button>
      <div className="nav-label">MAILBOX</div>
      <nav className="nav-list">
        {[['All mail', Inbox, '8'], ['Unread', Mail, String(emails.filter(e => e.unread).length)], ['Starred', Star, '']].map(([label, Icon, count]) => <button key={label} className={`nav-item ${activeFilter === label ? 'active' : ''}`} onClick={() => setActiveFilter(label)}><Icon size={17} /><span>{label}</span>{count && <b>{count}</b>}</button>)}
      </nav>
      <div className="nav-label category-label">CATEGORIES <button aria-label="Add category"><Plus size={14}/></button></div>
      <nav className="nav-list categories"><button className="nav-item" onClick={() => { setActiveFilter('All mail'); setQuery('Work'); }}><i className="category-dot purple"/><span>Work</span></button><button className="nav-item" onClick={() => { setActiveFilter('All mail'); setQuery('School'); }}><i className="category-dot orange"/><span>School</span></button><button className="nav-item" onClick={() => { setActiveFilter('All mail'); setQuery('Personal'); }}><i className="category-dot green"/><span>Personal</span></button></nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16}/></div><strong>Your inbox, in conversation</strong><p>Less scrolling. More living.</p></div><button className="nav-item settings"><Settings2 size={17}/><span>Settings</span></button><div className="sidebar-footer"><span className="online-dot"/> All systems normal <CircleHelp size={15}/></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14}/> <strong>Inbox</strong></div><div className="top-actions"><span className="date-label"><Clock3 size={14}/> Monday, June 16</span><button className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">A</div></div></header>
      <div className="workspace-grid">
        <section className="inbox-column">
          <div className="inbox-heading"><div><div className="eyebrow">YOUR MAILBOX</div><h1>Inbox <span className="count-pill">{emails.length}</span></h1><p>A little more human, one email at a time.</p></div><button className="more-button" aria-label="More options"><MoreHorizontal size={19}/></button></div>
          <div className="mail-search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your inbox..."/><kbd>⌘ K</kbd></div>
          <div className="inbox-toolbar"><span>{activeFilter === 'All mail' ? 'ALL MESSAGES' : activeFilter.toUpperCase()}</span><button onClick={() => setActiveFilter('All mail')}>Newest first <ChevronDown size={14}/></button></div>
          <div className="email-list">{visibleEmails.map(email => <button className={`email-card ${selectedId === email.id ? 'selected' : ''} ${email.unread ? 'unread' : ''}`} key={email.id} onClick={() => chooseEmail(email)}>
            <div className={`sender-avatar ${email.color}`}>{email.initials}</div><div className="email-card-main"><div className="email-card-top"><strong>{email.name}</strong><time>{email.time}</time></div><div className="email-subject">{email.subject}</div><div className="email-preview">{email.preview}</div></div>{email.starred && <Star className="star-icon" size={14} fill="currentColor"/>}
          </button>)}{visibleEmails.length === 0 && <div className="empty-search"><Search size={20}/><strong>No emails found</strong><span>Try another name or search term.</span></div>}</div>
          <div className="list-footer">Showing {visibleEmails.length} of {emails.length} messages <span>·</span> <span className="sync-status"><i/> Synced just now</span></div>
        </section>

        <section className="conversation-column">
          <div className="section-title"><div className="eyebrow">YOUR ASSISTANT</div><span className="live-pill"><i/> READY TO LISTEN</span></div>
          <div className="conversation-card">
            <div className="conversation-header"><div className="assistant-avatar"><AudioLines size={18}/></div><div><strong>VoiceMail</strong><span>Your personal email companion</span></div><button className="icon-button small" title="Speak last response" onClick={() => { const last = [...messages].reverse().find(m => m.role === 'assistant' && m.text); if (last) say(last.text); }}><Volume2 size={17}/></button></div>
            <div className="chat-scroll">
              {messages.map((message, i) => <div className={`message-row ${message.role === 'user' ? 'user-row' : ''}`} key={i}>
                {message.role === 'assistant' && <div className="mini-assistant"><AudioLines size={13}/></div>}
                <div className={`message-bubble ${message.role === 'user' ? 'user-bubble' : ''} ${message.kind === 'hint' ? 'hint-bubble' : ''}`}><p>{message.text}</p><time>{message.time}</time></div>
              </div>)}
              {processing && <div className="message-row"><div className="mini-assistant"><AudioLines size={13}/></div><div className="message-bubble typing-bubble"><span/><span/><span/><small>Thinking</small></div></div>}
              <div ref={chatEnd}/>
            </div>
            <div className={`voice-control ${listening ? 'is-listening' : ''} ${speaking ? 'is-speaking' : ''}`}>
              <div className="voice-halo halo-one"/><div className="voice-halo halo-two"/>
              <button className="mic-button" onClick={toggleListening} aria-label={listening ? 'Stop listening' : 'Start voice command'}><Mic size={23} fill={listening ? 'currentColor' : 'none'}/></button>
            </div>
            <div className="listening-label">{listening ? <><span className="sound-wave"><i/><i/><i/><i/><i/></span> Listening... speak now</> : speaking ? 'Speaking your response...' : speechSupported ? 'Tap to talk to your inbox' : 'Voice input unavailable — type below'}</div>
            <div className="command-form"><input value={command} onChange={e => setCommand(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') runCommand(command); }} placeholder="Or type a command..." aria-label="Type an email command"/><button onClick={() => runCommand(command)} aria-label="Send command" disabled={processing || !command.trim()}><Send size={16}/></button></div>
            <div className="suggestion-area"><span>TRY ASKING</span><div className="suggestions">{suggestions.map(s => <button key={s} onClick={() => runCommand(s)}>{s}<ChevronRight size={12}/></button>)}</div></div>
          </div>
          <div className="privacy-note"><div className="privacy-icon"><Check size={13}/></div><span>Your emails stay yours. This demo runs entirely in your browser.</span></div>
        </section>

        <section className="reading-column">
          {selected ? <><div className="reader-toolbar"><div><button className="reader-action" title="Back to inbox"><ChevronLeft size={17}/></button><button className="reader-action" title="Archive"><Inbox size={16}/></button></div><div><button className="reader-action" title="Previous email"><ChevronLeft size={16}/></button><button className="reader-action" title="Next email"><ChevronRight size={16}/></button><button className="reader-action" title="More"><MoreHorizontal size={17}/></button></div></div>
            <article className="email-reader"><div className="reader-category"><span className={`category-dot ${selected.category === 'School' ? 'orange' : selected.category === 'Personal' ? 'green' : 'purple'}`}/>{selected.category.toUpperCase()}<span className="reader-date">{selected.date}</span></div><h2>{selected.subject}</h2><div className="sender-line"><div className={`sender-avatar ${selected.color}`}>{selected.initials}</div><div className="sender-meta"><strong>{selected.name}</strong><span>{selected.email}</span></div><span className="reader-time">{selected.time}</span><button className="icon-button small" aria-label="Star email" onClick={() => setEmails(list => list.map(e => e.id === selected.id ? { ...e, starred: !e.starred } : e))}><Star size={16} fill={selected.starred ? 'currentColor' : 'none'} className={selected.starred ? 'gold' : ''}/></button></div>
              <div className="email-body">{formatBody(selected.body)}</div><div className="reader-divider"/><div className="reader-actions"><button className="reply-button" onClick={() => startDraft({ to: `${selected.name} <${selected.email}>`, subject: `Re: ${selected.subject}`, body: `Hi ${selected.name.split(' ')[0]},\n\n\nBest,\nAlex`, mode: 'reply', sourceId: selected.id })}><PenLine size={15}/> Reply</button><button className="forward-button" onClick={() => startDraft({ subject: `Fwd: ${selected.subject}`, body: `\n\n---------- Forwarded message ----------\nFrom: ${selected.name} <${selected.email}>\nSubject: ${selected.subject}\n\n${selected.body}` })}>Forward <ChevronRight size={14}/></button></div>
            </article>
          </> : <div className="no-selection">Select an email to read it.</div>}
        </section>
      </div>
    </main>

    {draft && <div className="draft-overlay" role="presentation"><section className="draft-panel" role="dialog" aria-modal="true" aria-label="Email draft"><header className="draft-header"><div><div className="draft-icon"><PenLine size={16}/></div><div><strong>{draft.mode === 'reply' ? 'Reply' : 'New message'}</strong><span>Draft · saved just now</span></div></div><button className="icon-button" onClick={() => { setDraft(null); setConfirmSend(false); }} aria-label="Close draft"><X size={18}/></button></header>
      <div className="draft-fields"><label>To<input value={draft.to} onChange={e => setDraft({ ...draft, to: e.target.value })} placeholder="name@example.com"/></label><label>Subject<input value={draft.subject} onChange={e => setDraft({ ...draft, subject: e.target.value })} placeholder="Add a subject"/></label></div>
      <textarea className="draft-body" value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} placeholder="Write your message..." aria-label="Email message"/>
      <div className="draft-footer"><span><Check size={13}/> Saved locally</span>{confirmSend ? <div className="confirm-send"><span>Send this demo email?</span><button className="cancel-send" onClick={() => setConfirmSend(false)}>Cancel</button><button className="send-button" onClick={sendDraft}><Send size={14}/> Confirm send</button></div> : <button className="send-button" onClick={() => setConfirmSend(true)}><Send size={14}/> Send email <ChevronDown size={13}/></button>}</div>
      <div className="draft-disclaimer">Demo only — sending will not contact anyone.</div></section></div>}
    {toast && <div className="toast"><div><Check size={15}/></div>{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={14}/></button></div>}
  </div>;
}

export default App;
