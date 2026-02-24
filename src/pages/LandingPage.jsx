import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './LandingPage.css';

const LandingPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleTryDemo = () => {
    if (isAuthenticated) {
      navigate('/app');
    } else {
      setShowLoginModal(true);
    }
  };

  return (
    <div className="landing">
      {/* ── Animated Background ── */}
      <div className="landing-bg">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
        <div className="grid-overlay"></div>
        <div className="particles">
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className="particle"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 8}s`,
                animationDuration: `${6 + Math.random() * 8}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* ── Hero Section ── */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge mono">
            <span className="badge-dot"></span>
            Next Generation AI
          </div>

          <h1 className="hero-title">
            <span className="title-line">The Future of</span>
            <span className="title-line gradient-text">AI Conversation</span>
            <span className="title-line">Starts Here</span>
          </h1>

          <p className="hero-description">
            Experience an AI chatbot that truly remembers you. Powered by RAG memory,
            real-time streaming, and adaptive personalities — this isn't just another
            chatbot, it's a new era of intelligent conversation.
          </p>

          <div className="hero-cta">
            <button className="btn btn-primary btn-lg glow-btn" onClick={handleTryDemo}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              Try Demo
            </button>
            <Link to="/signup" className="btn btn-secondary btn-lg">
              Get Started Free
            </Link>
            <Link to="/login" className="btn btn-ghost btn-lg">
              Login →
            </Link>
          </div>

          <div className="hero-stats">
            <div className="stat">
              <span className="stat-value text-cyan">∞</span>
              <span className="stat-label">Memory</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat">
              <span className="stat-value text-purple">SSE</span>
              <span className="stat-label">Real-time Stream</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat">
              <span className="stat-value text-cyan">4</span>
              <span className="stat-label">AI Roles</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="demo-terminal">
            <div className="terminal-header">
              <div className="terminal-dots">
                <span className="dot red"></span>
                <span className="dot orange"></span>
                <span className="dot green"></span>
              </div>
              <span className="terminal-title mono">neuralchat — live</span>
            </div>
            <div className="terminal-body">
              <div className="terminal-msg user-msg">
                <span className="msg-role">You</span>
                <span className="msg-text">Remember what we discussed about React hooks last week?</span>
              </div>
              <div className="terminal-msg ai-msg">
                <span className="msg-role">NeuralChat</span>
                <div className="msg-text">
                  <span className="typing-text">Of course! Last week we covered useState, useEffect, and custom hooks. You were particularly interested in...</span>
                  <span className="cursor-blink">|</span>
                </div>
              </div>
              <div className="memory-badge">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="2">
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 14a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm1-5h-2V7h2z"/>
                </svg>
                <span className="mono">Memory recalled from conversation #42</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className="features-section">
        <div className="section-header">
          <span className="section-number mono">01 — Features</span>
          <h2 className="section-title">Built Different</h2>
          <p className="section-subtitle">
            Three core capabilities that set NeuralChat apart from every other chatbot.
          </p>
        </div>

        <div className="features-grid">
          <div className="feature-card feature-memory">
            <div className="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v6l4 2"/>
              </svg>
            </div>
            <h3>Infinite Memory</h3>
            <p>
              Remembers past conversations using RAG and Pinecone vector search.
              Short-term context from MongoDB + long-term recall from embeddings.
            </p>
            <div className="feature-tags">
              <span className="badge badge-green">MongoDB</span>
              <span className="badge badge-purple">Pinecone</span>
            </div>
          </div>

          <div className="feature-card feature-stream">
            <div className="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--accent-purple)" strokeWidth="1.5">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
              </svg>
            </div>
            <h3>Live Streaming</h3>
            <p>
              Responses appear word-by-word in real-time via Server-Sent Events.
              No more waiting — see the AI think as it generates.
            </p>
            <div className="feature-tags">
              <span className="badge badge-cyan">SSE</span>
              <span className="badge badge-orange">Gemini 2.5</span>
            </div>
          </div>

          <div className="feature-card feature-roles">
            <div className="feature-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="1.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <h3>AI Personalities</h3>
            <p>
              Choose from 4 roles — Assistant, Coder, Teacher, Creative.
              Same model, different system prompts, completely different behavior.
            </p>
            <div className="feature-tags">
              <span className="badge badge-cyan">Coder</span>
              <span className="badge badge-purple">Teacher</span>
              <span className="badge badge-green">Creative</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Experience the Future?</h2>
          <p>Start chatting with an AI that actually remembers you.</p>
          <div className="cta-buttons">
            <button className="btn btn-primary btn-lg glow-btn" onClick={handleTryDemo}>
              Launch Demo
            </button>
            <Link to="/signup" className="btn btn-secondary btn-lg">
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="landing-footer">
        <p>
          Built by <strong>Fzee-Tech</strong> — AI Chatbot with Memory
          <br />
          <span className="text-dim" style={{ fontSize: '0.8rem' }}>
            Powered by Google Gemini · TypeScript · Pinecone · MongoDB
          </span>
        </p>
      </footer>

      {/* ── Login Required Modal ── */}
      {showLoginModal && (
        <div className="modal-overlay" onClick={() => setShowLoginModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLoginModal(false)}>×</button>
            <div className="modal-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <h2>Login Required</h2>
            <p>You need to be logged in to try the demo. Create a free account or login to continue.</p>
            <div className="modal-actions">
              <Link to="/login" className="btn btn-primary w-full" onClick={() => setShowLoginModal(false)}>
                Login
              </Link>
              <Link to="/signup" className="btn btn-secondary w-full" onClick={() => setShowLoginModal(false)}>
                Create Account
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
