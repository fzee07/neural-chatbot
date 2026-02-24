import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { chatApi } from '../services/api.js';
import MarkdownRenderer from '../components/MarkdownRenderer.jsx';
import './ChatPage.css';

const ROLE_OPTIONS = [
  { value: 'assistant', label: 'Assistant', icon: '🤖', color: 'cyan' },
  { value: 'coder', label: 'Coder', icon: '💻', color: 'green' },
  { value: 'teacher', label: 'Teacher', icon: '📚', color: 'orange' },
  { value: 'creative', label: 'Creative', icon: '🎨', color: 'purple' },
];

const ChatPage = () => {
  const { user, token, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  // State
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [connectionError, setConnectionError] = useState('');

  // New conversation modal
  const [showNewChat, setShowNewChat] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState('assistant');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Load conversations
  const loadConversations = useCallback(async () => {
    if (!token) return;
    setConnectionError('');
    try {
      const response = await chatApi.getConversations(token);
      setConversations(response.data || []);
    } catch (err) {
      console.error('Failed to load conversations:', err);
      setConnectionError('Unable to connect to the server. Please make sure the backend is running on http://localhost:3000');
    } finally {
      setLoadingConversations(false);
    }
  }, [token]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Load messages when conversation changes
  const loadMessages = useCallback(async (conversationId) => {
    if (!token || !conversationId) return;
    setLoadingMessages(true);
    try {
      const response = await chatApi.getMessages(token, conversationId);
      setMessages(response.data || []);
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, [token]);

  const handleSelectConversation = (conv) => {
    setActiveConversation(conv);
    loadMessages(conv._id);
    setSidebarOpen(false);
    setStreamingContent('');
  };

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  // Create new conversation
  const handleCreateConversation = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      const response = await chatApi.createConversation(token, {
        title: newTitle.trim(),
        chatRole: newRole,
      });
      const newConv = response.data;
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversation(newConv);
      setMessages([]);
      setShowNewChat(false);
      setNewTitle('');
      setNewRole('assistant');
      setSidebarOpen(false);
    } catch (err) {
      console.error('Failed to create conversation:', err);
    }
  };

  // Delete conversation
  const handleDeleteConversation = async (e, convId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;

    try {
      await chatApi.deleteConversation(token, convId);
      setConversations((prev) => prev.filter((c) => c._id !== convId));
      if (activeConversation?._id === convId) {
        setActiveConversation(null);
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  // Send message with streaming
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isStreaming || !activeConversation) return;

    const userMsg = inputMessage.trim();
    setInputMessage('');
    setIsStreaming(true);
    setStreamingContent('');

    // Add user message to UI immediately
    const tempUserMsg = {
      _id: 'temp-user-' + Date.now(),
      role: 'user',
      content: userMsg,
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      // Abort controller for cancellation
      abortControllerRef.current = new AbortController();

      const response = await fetch(
        `http://localhost:3000/api/chat/conversations/${activeConversation._id}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message: userMsg, stream: true }),
          signal: abortControllerRef.current.signal,
        }
      );

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.type === 'chunk') {
                fullContent += data.content;
                setStreamingContent(fullContent);
              } else if (data.type === 'done') {
                // Stream complete — add AI message to messages array
                const aiMsg = {
                  _id: data.messageId,
                  role: 'model',
                  content: data.fullContent || fullContent,
                };
                setMessages((prev) => [...prev, aiMsg]);
                setStreamingContent('');
              } else if (data.type === 'error') {
                console.error('Stream error:', data.message);
                const errMsg = {
                  _id: 'error-' + Date.now(),
                  role: 'model',
                  content: `⚠️ Error: ${data.message}`,
                };
                setMessages((prev) => [...prev, errMsg]);
                setStreamingContent('');
              }
            } catch {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }

      // If we accumulated content but never got a 'done' event
      if (fullContent && streamingContent) {
        const aiMsg = {
          _id: 'ai-' + Date.now(),
          role: 'model',
          content: fullContent,
        };
        setMessages((prev) => [...prev, aiMsg]);
        setStreamingContent('');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Streaming failed:', err);
        const errMsg = {
          _id: 'error-' + Date.now(),
          role: 'model',
          content: `⚠️ Failed to get response: ${err.message}`,
        };
        setMessages((prev) => [...prev, errMsg]);
        setStreamingContent('');
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
      // Refresh conversations to update lastActivity
      loadConversations();
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getRoleBadge = (role) => {
    const roleInfo = ROLE_OPTIONS.find((r) => r.value === role);
    if (!roleInfo) return null;
    return (
      <span className={`badge badge-${roleInfo.color}`}>
        {roleInfo.icon} {roleInfo.label}
      </span>
    );
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  if (!isAuthenticated) return null;

  return (
    <div className="chat-page">
      {/* ── Sidebar ── */}
      <aside className={`chat-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="brand-icon-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7l10 5 10-5-10-5z" fill="url(#g1)" opacity="0.9"/>
                <path d="M2 17l10 5 10-5" stroke="url(#g2)" strokeWidth="1.5" fill="none"/>
                <path d="M2 12l10 5 10-5" stroke="url(#g2)" strokeWidth="1.5" fill="none"/>
                <defs>
                  <linearGradient id="g1" x1="2" y1="2" x2="22" y2="12">
                    <stop stopColor="#00e5ff"/><stop offset="1" stopColor="#b388ff"/>
                  </linearGradient>
                  <linearGradient id="g2" x1="2" y1="12" x2="22" y2="22">
                    <stop stopColor="#00e5ff"/><stop offset="1" stopColor="#b388ff"/>
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <span className="sidebar-brand-text">NeuralChat</span>
          </div>
          <button className="sidebar-close-btn" onClick={() => setSidebarOpen(false)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <button className="new-chat-btn" onClick={() => setShowNewChat(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Chat
        </button>

        <div className="conversations-list">
          {loadingConversations ? (
            <div className="sidebar-loading">
              <div className="spinner"></div>
            </div>
          ) : connectionError ? (
            <div className="sidebar-empty">
              <p className="text-dim" style={{ color: 'var(--accent-coral, #ff6b6b)' }}>⚠️ Connection Error</p>
              <p className="text-dim" style={{ fontSize: '0.75rem' }}>{connectionError}</p>
              <button className="btn btn-ghost btn-sm" onClick={loadConversations} style={{ marginTop: '8px' }}>
                Retry
              </button>
            </div>
          ) : conversations.length === 0 ? (
            <div className="sidebar-empty">
              <p className="text-dim">No conversations yet</p>
              <p className="text-dim" style={{ fontSize: '0.8rem' }}>Click "New Chat" to start</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv._id}
                className={`conversation-item ${activeConversation?._id === conv._id ? 'active' : ''}`}
                onClick={() => handleSelectConversation(conv)}
              >
                <div className="conv-info">
                  <span className="conv-title">{conv.title || 'Untitled'}</span>
                  <div className="conv-meta">
                    {getRoleBadge(conv.chatRole)}
                    <span className="conv-time">{formatTime(conv.lastActivity || conv.updatedAt)}</span>
                  </div>
                </div>
                <button
                  className="conv-delete"
                  onClick={(e) => handleDeleteConversation(e, conv._id)}
                  title="Delete conversation"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14H7L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span className="sidebar-username">{user?.name}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* ── Mobile overlay ── */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* ── Main Chat Area ── */}
      <main className="chat-main">
        {/* Chat Header */}
        <div className="chat-header">
          <button className="mobile-menu-btn" onClick={() => setSidebarOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>

          {activeConversation ? (
            <div className="chat-header-info">
              <h2>{activeConversation.title}</h2>
              <div className="chat-header-meta">
                {getRoleBadge(activeConversation.chatRole)}
                <span className="text-dim" style={{ fontSize: '0.75rem' }}>
                  {activeConversation.messageCount || 0} messages
                </span>
              </div>
            </div>
          ) : (
            <div className="chat-header-info">
              <h2>NeuralChat</h2>
              <span className="text-dim" style={{ fontSize: '0.8rem' }}>Select a conversation or start a new one</span>
            </div>
          )}

          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')} title="Back to home">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </button>
        </div>

        {/* Messages Area */}
        <div className="chat-messages">
          {!activeConversation ? (
            <div className="chat-empty-state">
              <div className="empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1" opacity="0.5">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <h3>Welcome to NeuralChat</h3>
              {connectionError ? (
                <>
                  <p className="text-secondary" style={{ color: 'var(--accent-coral, #ff6b6b)' }}>
                    ⚠️ {connectionError}
                  </p>
                  <button className="btn btn-primary" onClick={loadConversations}>
                    Retry Connection
                  </button>
                </>
              ) : (
                <>
                  <p className="text-secondary">Create a new conversation to start chatting with AI</p>
                  <button className="btn btn-primary" onClick={() => setShowNewChat(true)}>
                    Start New Chat
                  </button>
                </>
              )}
            </div>
          ) : loadingMessages ? (
            <div className="chat-loading">
              <div className="spinner"></div>
              <p className="text-dim mt-2">Loading messages...</p>
            </div>
          ) : (
            <>
              {messages.length === 0 && !streamingContent && (
                <div className="chat-empty-state">
                  <div className="empty-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="1.5" opacity="0.5">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                  </div>
                  <h3>Start the conversation</h3>
                  <p className="text-secondary">Send a message to begin chatting</p>
                </div>
              )}

              {messages.map((msg) => (
                <div key={msg._id} className={`message ${msg.role === 'user' ? 'message-user' : 'message-ai'}`}>
                  <div className="message-avatar">
                    {msg.role === 'user' ? (
                      <div className="avatar-user">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</div>
                    ) : (
                      <div className="avatar-ai">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                          <path d="M2 17l10 5 10-5"/>
                          <path d="M2 12l10 5 10-5"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="message-content">
                    <div className="message-role mono">
                      {msg.role === 'user' ? 'You' : 'NeuralChat'}
                    </div>
                    <div className="message-body">
                      {msg.role === 'user' ? (
                        <p>{msg.content}</p>
                      ) : (
                        <MarkdownRenderer content={msg.content} />
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Streaming message */}
              {isStreaming && streamingContent && (
                <div className="message message-ai streaming">
                  <div className="message-avatar">
                    <div className="avatar-ai streaming-pulse">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                        <path d="M2 17l10 5 10-5"/>
                        <path d="M2 12l10 5 10-5"/>
                      </svg>
                    </div>
                  </div>
                  <div className="message-content">
                    <div className="message-role mono">NeuralChat</div>
                    <div className="message-body">
                      <MarkdownRenderer content={streamingContent} />
                    </div>
                  </div>
                </div>
              )}

              {/* Typing indicator when streaming but no content yet */}
              {isStreaming && !streamingContent && (
                <div className="message message-ai">
                  <div className="message-avatar">
                    <div className="avatar-ai streaming-pulse">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                        <path d="M2 17l10 5 10-5"/>
                        <path d="M2 12l10 5 10-5"/>
                      </svg>
                    </div>
                  </div>
                  <div className="message-content">
                    <div className="message-role mono">NeuralChat</div>
                    <div className="message-body">
                      <div className="typing-indicator">
                        <span></span><span></span><span></span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Bar */}
        {activeConversation && (
          <form className="chat-input-bar" onSubmit={handleSendMessage}>
            <input
              ref={inputRef}
              type="text"
              className="chat-input"
              placeholder="Type your message..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={isStreaming}
              autoFocus
            />
            <button
              type="submit"
              className="chat-send-btn"
              disabled={!inputMessage.trim() || isStreaming}
            >
              {isStreaming ? (
                <div className="spinner" style={{ width: 18, height: 18 }}></div>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              )}
            </button>
          </form>
        )}
      </main>

      {/* ── New Chat Modal ── */}
      {showNewChat && (
        <div className="modal-overlay" onClick={() => setShowNewChat(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowNewChat(false)}>×</button>
            <h2>New Conversation</h2>
            <p>Give your chat a title and choose an AI personality.</p>

            <form onSubmit={handleCreateConversation} className="new-chat-form">
              <div className="input-group">
                <label className="input-label">Chat Title</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g., Learning TypeScript"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="input-group">
                <label className="input-label">AI Role</label>
                <div className="role-grid">
                  {ROLE_OPTIONS.map((role) => (
                    <button
                      key={role.value}
                      type="button"
                      className={`role-option ${newRole === role.value ? 'selected' : ''}`}
                      onClick={() => setNewRole(role.value)}
                    >
                      <span className="role-icon">{role.icon}</span>
                      <span className="role-name">{role.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-full" disabled={!newTitle.trim()}>
                Create Chat
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatPage;
