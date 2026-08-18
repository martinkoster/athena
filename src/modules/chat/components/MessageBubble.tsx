import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';
import type { Message } from '../types';

function CopyButton({ text }: { text: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 transition-colors"
      title={t('chat.copy')}
    >
      {copied ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
      {copied ? t('chat.copied') : t('chat.copy')}
    </button>
  );
}

interface CodeProps {
  inline?: boolean;
  className?: string;
  children?: React.ReactNode;
}

function CodeBlock({ inline, className, children }: CodeProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className ?? '');
  const language = match ? match[1] : '';
  const code = String(children ?? '').replace(/\n$/, '');

  if (inline) {
    return (
      <code className="bg-gray-100 text-gray-800 rounded px-1 py-0.5 text-xs font-mono">
        {children}
      </code>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-lg overflow-hidden my-2">
      <button
        onClick={handleCopy}
        className="absolute right-2 top-2 z-10 opacity-0 group-hover:opacity-100 flex items-center gap-1 text-xs bg-gray-700 text-gray-300 hover:bg-gray-600 px-2 py-1 rounded transition-opacity"
      >
        {copied ? <Check size={11} /> : <Copy size={11} />}
        {copied ? t('chat.copied') : t('chat.copy')}
      </button>
      <SyntaxHighlighter
        language={language || 'text'}
        style={vscDarkPlus}
        customStyle={{ margin: 0, borderRadius: '0.5rem', fontSize: '0.75rem' }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

const markdownComponents = {
  code: CodeBlock,
};

interface Props {
  message: Message | { role: 'assistant'; content: string; streaming?: boolean };
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === 'user';
  const isStreaming = 'streaming' in message && message.streaming;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} px-4 py-1`}>
      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
        isUser
          ? 'bg-indigo-600 text-white'
          : 'bg-gray-100 text-gray-900'
      }`}>
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="text-sm prose prose-sm max-w-none
            prose-p:my-1 prose-headings:mt-2 prose-headings:mb-1
            prose-ul:my-1 prose-ol:my-1 prose-li:my-0
            prose-pre:my-0 prose-pre:p-0 prose-pre:bg-transparent
            prose-code:before:content-none prose-code:after:content-none
            prose-blockquote:border-indigo-300 prose-blockquote:text-gray-600">
            {isStreaming && !message.content ? (
              <span className="inline-flex gap-1 items-center text-gray-500 text-xs">
                <span className="animate-pulse">●</span>
                <span className="animate-pulse delay-100">●</span>
                <span className="animate-pulse delay-200">●</span>
              </span>
            ) : (
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        )}

        {!isUser && !isStreaming && message.content && (
          <div className="mt-1.5 flex justify-end">
            <CopyButton text={message.content} />
          </div>
        )}
      </div>
    </div>
  );
}
