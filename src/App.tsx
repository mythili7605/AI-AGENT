import { useState, useRef, useEffect } from 'react'
import {
    SquarePen,
    Search,
    MessageSquare,
    Sparkles,
    ChevronDown,
    Gift,
    Plus,
    Mic,
    Send,
    Image as ImageIcon,
    PenTool,
    Globe,
    X,
    Volume2,
    Key
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

interface SearchResult {
    url: string;
    title: string;
    snippet: string;
}

interface Message {
    id: string;
    sender: 'user' | 'ai' | 'system';
    text: string;
    type?: 'text' | 'image' | 'search';
    imageUrl?: string;
    searchResult?: SearchResult[];
}

interface Chat {
    id: string;
    title: string;
    messages: Message[];
}

function App() {
    const [chats, setChats] = useState<Chat[]>([
        {
            id: 'welcome-chat',
            title: 'Vibe Coding with Antigravity',
            messages: [
                {
                    id: 'welcome-1',
                    sender: 'user',
                    text: 'Tell me about vibe coding!'
                },
                {
                    id: 'welcome-2',
                    sender: 'ai',
                    text: 'Vibe coding is the workflow where developers guide AI agents to write complete high-fidelity systems, focusing on core design principles, rich aesthetics, and structured architectures, while letting agent systems write and debug the code blocks.'
                }
            ]
        }
    ]);
    const [activeChatId, setActiveChatId] = useState<string | null>(null);
    const [inputValue, setInputValue] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isAudioMode, setIsAudioMode] = useState(false);
    const [audioStatus, setAudioStatus] = useState('Listening...');
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    // API Key State variables
    const [apiKey, setApiKey] = useState(() => {
        return import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem('gemini_api_key') || '';
    });
    const [showSettings, setShowSettings] = useState(false);
    const [tempKey, setTempKey] = useState(apiKey);

    const feedRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-scroll to bottom of feed on new message
    useEffect(() => {
        if (feedRef.current) {
            feedRef.current.scrollTop = feedRef.current.scrollHeight;
        }
    }, [chats, activeChatId, isGenerating]);

    const activeChat = chats.find(c => c.id === activeChatId) || null;

    const handleNewChat = () => {
        setActiveChatId(null);
        setInputValue('');
        setIsHistoryOpen(false);
        if (inputRef.current) inputRef.current.focus();
    };

    const handleSelectChat = (chatId: string) => {
        setActiveChatId(chatId);
        setInputValue('');
        setIsHistoryOpen(false);
    };

    const runGeminiResponse = async (userMessage: string, chatId: string) => {
        setIsGenerating(true);

        try {
            const currentChat = chats.find(c => c.id === chatId);
            const messages = currentChat ? currentChat.messages : [];
            const payload = [...messages.slice(0, -1), { sender: 'user', text: userMessage }];

            const response = await fetch('http://localhost:3001/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: payload, apiKey })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Unknown server error');
            }

            setChats(prev => prev.map(chat => {
                if (chat.id === chatId) {
                    return {
                        ...chat,
                        messages: [
                            ...chat.messages.filter(m => !m.id.startsWith('msg-ai-log-')),
                            {
                                id: `msg-ai-${Date.now()}`,
                                sender: 'ai',
                                text: data.text,
                            }
                        ]
                    };
                }
                return chat;
            }));
        } catch (error: any) {
            console.error("Server API error:", error);
            setChats(prev => prev.map(chat => {
                if (chat.id === chatId) {
                    return {
                        ...chat,
                        messages: [
                            ...chat.messages.filter(m => !m.id.startsWith('msg-ai-log-')),
                            {
                                id: `msg-ai-${Date.now()}`,
                                sender: 'ai',
                                text: `⚠️ **Server Error**: ${error?.message || 'An error occurred during API request.'}`,
                            }
                        ]
                    };
                }
                return chat;
            }));
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSend = () => {
        if (!inputValue.trim()) return;

        const userMsg: Message = {
            id: `msg-user-${Date.now()}`,
            sender: 'user',
            text: inputValue
        };

        let targetChatId = activeChatId;

        if (!targetChatId) {
            const newId = `chat-${Date.now()}`;
            const newTitle = inputValue.length > 25 ? inputValue.slice(0, 25) + '...' : inputValue;
            const newChat: Chat = {
                id: newId,
                title: newTitle,
                messages: [userMsg]
            };
            setChats(prev => [newChat, ...prev]);
            setActiveChatId(newId);
            targetChatId = newId;
            setInputValue('');
            runGeminiResponse(inputValue, newId);
        } else {
            setChats(prev => prev.map(chat => {
                if (chat.id === targetChatId) {
                    return {
                        ...chat,
                        messages: [...chat.messages, userMsg]
                    };
                }
                return chat;
            }));
            setInputValue('');
            runGeminiResponse(inputValue, targetChatId);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handlePillClick = (type: 'image' | 'write' | 'search') => {
        if (type === 'image') {
            setInputValue('Create an image of ');
        } else if (type === 'write') {
            setInputValue('Write a typescript script to ');
        } else if (type === 'search') {
            setInputValue('Look up information about ');
        }
        if (inputRef.current) {
            inputRef.current.focus();
        }
    };

    const startVoiceCapture = () => {
        setIsAudioMode(true);
        setAudioStatus('Listening...');

        // Simulate speech detection
        setTimeout(() => {
            setAudioStatus('Processing voice...');
        }, 1500);

        setTimeout(() => {
            setIsAudioMode(false);
            const voicePrompts = [
                "Create an image of abstract golden geometry",
                "Write a typescript quicksort script",
                "Look up web developer conferences in 2026"
            ];
            const selected = voicePrompts[Math.floor(Math.random() * voicePrompts.length)];
            setInputValue(selected);
            // Auto-submit after selection
            setTimeout(() => {
                if (inputRef.current) {
                    inputRef.current.value = selected;
                }
            }, 50);
        }, 3000);
    };

    return (
        <div className="app-container">
            {/* Sidebar icon nav */}
            <aside className="sidebar">
                <div className="sidebar-top">
                    <div className="chatgpt-logo" onClick={handleNewChat} title="ChatGPT Home">
                        {/* Custom SVG ChatGPT logo representation */}
                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            width="24"
                            height="24"
                            className="text-white"
                        >
                            <path d="M20.12 10.37c-.12-1.09-.76-2.02-1.69-2.5a4.85 4.85 0 0 0-.2-3.8c-.77-.73-1.84-1.12-2.92-1.04a4.84 4.84 0 0 0-3.32-1.86A4.89 4.89 0 0 0 8.04 2.82c-.88-.23-1.82-.04-2.55.5A4.81 4.81 0 0 0 2.2 6.55c-.9.57-1.46 1.57-1.46 2.65 0 .28.04.56.12.83C.76 11.23.01 12.39.01 13.62c0 1.09.56 2.09 1.48 2.65a4.81 4.81 0 0 0 2.21 3.25c.78.71 1.84 1.09 2.92.98.67.66 1.57 1.05 2.53 1.13.3.02.6 0 .89-.06a4.84 4.84 0 0 0 3.32 1.86c1.17-.03 2.28-.59 3.02-1.52.88.23 1.8.04 2.53-.5a4.84 4.84 0 0 0 3.29-3.23c.9-.57 1.46-1.57 1.46-2.65 0-.28-.04-.56-.12-.83.74-.6 1.16-1.53 1.14-2.5-.03-1.08-.66-2.04-1.68-2.48zM12 16.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />
                        </svg>
                    </div>

                    <button className="sidebar-btn" title="New Chat" onClick={handleNewChat}>
                        <SquarePen size={18} />
                    </button>

                    <button className="sidebar-btn" title="Search Everything">
                        <Search size={18} />
                    </button>

                    <button
                        className={`sidebar-btn ${isHistoryOpen ? 'active' : ''}`}
                        title="Chat History"
                        onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                    >
                        <MessageSquare size={18} />
                    </button>
                </div>

                <div className="avatar-container">
                    <div className="user-avatar" title="MB initial icon">
                        MB
                    </div>
                </div>
            </aside>

            {/* Drawer slide-out for Chat History */}
            <div className={`history-drawer ${isHistoryOpen ? 'open' : ''}`}>
                <div className="history-header">Recent Conversations</div>
                <div className="drawer-scroller">
                    {chats.map(c => (
                        <button
                            key={c.id}
                            className={`history-item ${activeChatId === c.id ? 'active' : ''}`}
                            onClick={() => handleSelectChat(c.id)}
                        >
                            <MessageSquare size={13} className="history-item-icon" />
                            {c.title}
                        </button>
                    ))}
                    {chats.length === 0 && (
                        <div style={{ padding: '10px 12px', fontSize: '13px', color: 'var(--text-muted)' }}>
                            No history found
                        </div>
                    )}
                </div>
            </div>

            {/* Main panel container */}
            <main className={`main-panel ${isHistoryOpen ? 'with-drawer' : ''}`}>

                {/* Navigation header */}
                <header className="header-bar">
                    <div className="header-left">
                        <button className="header-dropdown-btn">
                            ChatGPT <ChevronDown size={14} />
                        </button>
                    </div>

                    <div className="header-right">
                        <button className="gift-button">
                            <Gift size={14} className="text-secondary" />
                            <span>Free offer</span>
                        </button>
                        <button className="icon-btn-header" title="Configure Gemini API Key" onClick={() => { setTempKey(apiKey); setShowSettings(true); }}>
                            <Key size={16} />
                        </button>
                        <button className="icon-btn-header" title="Toggle audio view" onClick={startVoiceCapture}>
                            <Volume2 size={16} />
                        </button>
                    </div>
                </header>

                {/* Central Chat Stream */}
                <div className="chat-center" ref={feedRef}>

                    {!activeChat ? (
                        /* Home start state screen */
                        <div className="start-screen">
                            <h2 className="start-title">Ready when you are.</h2>
                        </div>
                    ) : (
                        /* Conversational feed */
                        <div className="message-feed">
                            {activeChat.messages.map(msg => (
                                <div key={msg.id} className="message-bubble">
                                    <div className={`message-sender-avatar ${msg.sender}`}>
                                        {msg.sender === 'user' ? 'MB' : (
                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14.5h-2v-2h2v2zm0-4.5h-2V7h2v5z" />
                                            </svg>
                                        )}
                                    </div>

                                    <div className="message-content">
                                        {/* Render message body content using React Markdown */}
                                        <div className="markdown-body" style={{ fontSize: '14.5px', lineHeight: '1.6' }}>
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={{
                                                    code({ node, inline, className, children, ...props }: any) {
                                                        const match = /language-(\w+)/.exec(className || '')
                                                        return !inline && match ? (
                                                            <div style={{ margin: '12px 0', borderRadius: '8px', overflow: 'hidden' }}>
                                                                <SyntaxHighlighter
                                                                    style={vscDarkPlus as any}
                                                                    language={match[1]}
                                                                    PreTag="div"
                                                                    {...props}
                                                                >
                                                                    {String(children).replace(/\n$/, '')}
                                                                </SyntaxHighlighter>
                                                            </div>
                                                        ) : (
                                                            <code className={className} {...props} style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-subtle)', padding: '2.5px 5px', borderRadius: '4px', fontSize: '13px' }}>
                                                                {children}
                                                            </code>
                                                        )
                                                    }
                                                }}
                                            >
                                                {msg.text}
                                            </ReactMarkdown>
                                        </div>

                                        {/* Image result visual block preview */}
                                        {msg.type === 'image' && msg.imageUrl && (
                                            <div className="result-image-container">
                                                <img
                                                    src={msg.imageUrl}
                                                    alt="AI output visualization representation"
                                                    className="result-image"
                                                    referrerPolicy="no-referrer"
                                                />
                                                <div className="result-image-tag">
                                                    <span>Abstract Digital Render</span>
                                                    <Sparkles size={14} className="text-secondary" />
                                                </div>
                                            </div>
                                        )}

                                        {/* Look up / Search results visual mockup representation */}
                                        {msg.type === 'search' && msg.searchResult && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                                                {msg.searchResult.map((res, rIdx) => (
                                                    <a
                                                        key={rIdx}
                                                        href={res.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        style={{
                                                            display: 'block',
                                                            padding: '10px 14px',
                                                            borderRadius: '8px',
                                                            background: 'var(--bg-dark)',
                                                            border: '1px solid var(--border-subtle)',
                                                            textDecoration: 'none',
                                                            color: 'inherit',
                                                            transition: 'border-color 0.2s'
                                                        }}
                                                        onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-focus)'}
                                                        onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                                                    >
                                                        <div style={{ fontSize: '11px', color: 'var(--brand-purple)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                                                            <Globe size={11} /> {new URL(res.url).hostname}
                                                        </div>
                                                        <div style={{ fontSize: '13.5px', fontWeight: 500, color: 'var(--text-active)', marginBottom: '3px' }}>
                                                            {res.title}
                                                        </div>
                                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                            {res.snippet}
                                                        </div>
                                                    </a>
                                                ))}
                                            </div>
                                        )}

                                    </div>
                                </div>
                            ))}

                            {/* Generating loading dot animations */}
                            {isGenerating && (
                                <div className="message-bubble">
                                    <div className="message-sender-avatar ai">
                                        <svg viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14.5h-2v-2h2v2zm0-4.5h-2V7h2v5z" />
                                        </svg>
                                    </div>
                                    <div className="message-content">
                                        <div className="typing-indicator">
                                            <div className="typing-dot" />
                                            <div className="typing-dot" />
                                            <div className="typing-dot" />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                </div>

                {/* Input box section */}
                <div className="input-section">

                    <div className="input-container">
                        <button className="plus-btn" title="Add files attachment text selector">
                            <Plus size={20} />
                        </button>
                        <input
                            ref={inputRef}
                            type="text"
                            className="chat-input"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask anything"
                        />
                        <div className="input-actions-right">
                            {inputValue.trim() ? (
                                <button className="send-btn" onClick={handleSend} title="Send Message">
                                    <Send size={14} />
                                </button>
                            ) : (
                                <>
                                    <button className="mic-btn" onClick={startVoiceCapture} title="Simulate speech voice mode">
                                        <Mic size={16} />
                                    </button>
                                    <button className="soundwave-pill" onClick={startVoiceCapture} title="Toggle audio dashboard">
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M3 10v4M6 6v12M9 3v18M12 7v10M15 5v14M18 9v6M21 11v2" />
                                        </svg>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Central action pills - only show if there's no active chat thread */}
                    {!activeChat && (
                        <div className="pills-group">
                            <button className="action-pill" onClick={() => handlePillClick('image')}>
                                <ImageIcon size={14} />
                                <span>Create an image</span>
                            </button>

                            <button className="action-pill" onClick={() => handlePillClick('write')}>
                                <PenTool size={14} />
                                <span>Write or edit</span>
                            </button>

                            <button className="action-pill" onClick={() => handlePillClick('search')}>
                                <Globe size={14} />
                                <span>Look something up</span>
                            </button>
                        </div>
                    )}
                </div>
            </main>

            {/* Voice assistant simulation screen (Overlay Audio Mode) */}
            {isAudioMode && (
                <div className="audio-overlay">
                    <button className="audio-close-btn" onClick={() => setIsAudioMode(false)}>
                        <X size={14} /> <span>Cancel</span>
                    </button>

                    <div className="audio-wave-container">
                        <div className="audio-wave-bar" />
                        <div className="audio-wave-bar" />
                        <div className="audio-wave-bar" />
                        <div className="audio-wave-bar" />
                        <div className="audio-wave-bar" />
                        <div className="audio-wave-bar" />
                        <div className="audio-wave-bar" />
                    </div>

                    <div className="audio-status-text">{audioStatus}</div>
                    <div className="audio-subtext">ChatGPT Audio Mode Simulation</div>
                </div>
            )}

            {/* Settings Screen Overlay */}
            {showSettings && (
                <div className="settings-overlay">
                    <div className="settings-modal">
                        <div className="settings-header">
                            <h3>Settings</h3>
                            <button className="close-settings-btn" onClick={() => setShowSettings(false)}>
                                <X size={16} />
                            </button>
                        </div>
                        <div className="settings-body">
                            <div className="settings-field">
                                <label>Gemini API Key</label>
                                <div className="key-input-container">
                                    <input
                                        type="password"
                                        placeholder="Enter your Gemini API key..."
                                        value={tempKey}
                                        onChange={(e) => setTempKey(e.target.value)}
                                    />
                                    <button className="save-key-btn" onClick={() => {
                                        setApiKey(tempKey);
                                        localStorage.setItem('gemini_api_key', tempKey);
                                        setShowSettings(false);
                                    }}>
                                        Save
                                    </button>
                                </div>
                                <p className="settings-tip">
                                    Get your developer API key from the <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer">Google AI Studio</a>.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;
