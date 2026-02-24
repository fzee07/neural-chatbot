import { useEffect, useRef, useMemo } from 'react';
import { marked } from 'marked';
import hljs from 'highlight.js';
import 'highlight.js/styles/github-dark-dimmed.css';
import './MarkdownRenderer.css';

// Configure marked for security and style
marked.setOptions({
  breaks: true,
  gfm: true,
});

const MarkdownRenderer = ({ content }) => {
  const containerRef = useRef(null);

  const htmlContent = useMemo(() => {
    if (!content) return '';

    // Custom renderer for code blocks
    const renderer = new marked.Renderer();

    renderer.code = function ({ text, lang }) {
      const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
      const highlighted = hljs.highlight(text, { language }).value;

      return `
        <div class="code-block-wrapper">
          <div class="code-block-header">
            <span class="code-block-lang">${language.toUpperCase()}</span>
            <button class="code-copy-btn" onclick="
              navigator.clipboard.writeText(this.closest('.code-block-wrapper').querySelector('code').textContent);
              this.textContent='Copied!';
              setTimeout(()=>this.textContent='Copy',2000);
            ">Copy</button>
          </div>
          <pre class="code-block-body"><code class="hljs language-${language}">${highlighted}</code></pre>
        </div>
      `;
    };

    renderer.codespan = function ({ text }) {
      return `<code class="inline-code">${text}</code>`;
    };

    return marked.parse(content, { renderer });
  }, [content]);

  // Highlight any code blocks that might have been missed
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.querySelectorAll('pre code:not(.hljs)').forEach((block) => {
        hljs.highlightElement(block);
      });
    }
  }, [htmlContent]);

  return (
    <div
      ref={containerRef}
      className="markdown-content"
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
};

export default MarkdownRenderer;
