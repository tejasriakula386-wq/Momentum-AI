import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { Heading, List, CheckSquare, Bold, Italic, Code, Quote, Eye, Edit3, Columns, Check, Minimize2, Maximize2 } from 'lucide-react';
import { motion } from 'motion/react';

interface MarkdownEditorProps {
  content: string;
  onChange: (value: string) => void;
  isDark: boolean;
  isRead: boolean;
  textareaId?: string;
}

// Simple but elegant and bulletproof custom Markdown parser
function MarkdownPreview({ content, isRead, isDark, onToggleCheckbox }: { content: string; isRead: boolean; isDark: boolean; onToggleCheckbox?: (lineIndex: number) => void }) {
  if (!content.trim()) {
    return (
      <div className="text-zinc-400 dark:text-zinc-500 italic text-xs py-8 text-center">
        No content to display. Start writing to see the formatted preview here!
      </div>
    );
  }

  const lines = content.split('\n');
  let inList = false;
  let inCodeBlock = false;
  let codeBlockLines: string[] = [];
  const parsedElements: React.ReactNode[] = [];

  const parseInlineStyles = (text: string): React.ReactNode[] => {
    // Process bold, italic, inline code
    const parts: React.ReactNode[] = [];
    let currentText = text;
    let index = 0;

    // Simple regex replacement matching for inline patterns
    // **bold** -> <strong>
    // *italic* -> <em>
    // `code` -> <code>
    
    // We can iterate and parse token by token
    while (currentText.length > 0) {
      const boldMatch = currentText.match(/^\*\*(.*?)\*\*/);
      const italicMatch = currentText.match(/^\*(.*?)\*/);
      const codeMatch = currentText.match(/^`(.*?)`/);

      if (boldMatch) {
        parts.push(<strong key={`b-${index}`} className="font-extrabold text-zinc-900 dark:text-zinc-50">{boldMatch[1]}</strong>);
        currentText = currentText.substring(boldMatch[0].length);
      } else if (italicMatch) {
        parts.push(<em key={`i-${index}`} className="italic text-zinc-800 dark:text-zinc-200">{italicMatch[1]}</em>);
        currentText = currentText.substring(italicMatch[0].length);
      } else if (codeMatch) {
        parts.push(
          <code key={`c-${index}`} className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/80 text-brand-600 dark:text-brand-400 border border-zinc-200/50 dark:border-zinc-700/40">
            {codeMatch[1]}
          </code>
        );
        currentText = currentText.substring(codeMatch[0].length);
      } else {
        // Find next special character index
        const nextSpecial = currentText.search(/[\*`]/);
        if (nextSpecial === -1) {
          parts.push(<span key={`t-${index}`}>{currentText}</span>);
          break;
        } else {
          parts.push(<span key={`t-${index}`}>{currentText.substring(0, nextSpecial)}</span>);
          currentText = currentText.substring(nextSpecial);
        }
      }
      index++;
    }

    return parts;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code blocks
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        parsedElements.push(
          <pre key={`codeblock-${i}`} className="p-4 rounded-xl bg-zinc-900 text-zinc-100 font-mono text-xs overflow-x-auto my-3 border border-zinc-800 relative select-text">
            <span className="absolute top-2 right-2 text-[9px] uppercase tracking-wider text-zinc-600 font-bold">Code</span>
            <code>{codeBlockLines.join('\n')}</code>
          </pre>
        );
        codeBlockLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    // Horizontal Rule
    if (line.trim() === '---' || line.trim() === '***') {
      parsedElements.push(<hr key={`hr-${i}`} className="my-5 border-t border-zinc-200 dark:border-zinc-800" />);
      continue;
    }

    // Headings
    if (line.startsWith('# ')) {
      parsedElements.push(<h1 key={`h1-${i}`} className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100 mt-5 mb-2.5 font-sans">{parseInlineStyles(line.substring(2))}</h1>);
      continue;
    }
    if (line.startsWith('## ')) {
      parsedElements.push(<h2 key={`h2-${i}`} className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 mt-4 mb-2 font-sans">{parseInlineStyles(line.substring(3))}</h2>);
      continue;
    }
    if (line.startsWith('### ')) {
      parsedElements.push(<h3 key={`h3-${i}`} className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100 mt-3.5 mb-1.5 font-sans">{parseInlineStyles(line.substring(4))}</h3>);
      continue;
    }

    // Blockquotes
    if (line.startsWith('> ')) {
      parsedElements.push(
        <blockquote key={`bq-${i}`} className="border-l-4 border-brand-500 bg-brand-500/[0.03] pl-4 py-2 my-3 rounded-r-lg text-zinc-600 dark:text-zinc-400 italic">
          {parseInlineStyles(line.substring(2))}
        </blockquote>
      );
      continue;
    }

    // Checkboxes (- [ ] or - [x])
    const checkedBoxMatch = line.match(/^-\s+\[(x|X)\]\s+(.*)/);
    const uncheckedBoxMatch = line.match(/^-\s+\[\s*\]\s+(.*)/);

    if (checkedBoxMatch) {
      const lineIdx = i;
      parsedElements.push(
        <div key={`chk-${i}`} className="flex items-start gap-2.5 my-1.5 cursor-pointer" onClick={() => onToggleCheckbox?.(lineIdx)}>
          <div className="w-4.5 h-4.5 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
            <Check className="w-3 h-3 text-emerald-500 stroke-[3]" />
          </div>
          <span className="text-zinc-400 line-through select-none">{parseInlineStyles(checkedBoxMatch[2])}</span>
        </div>
      );
      continue;
    }

    if (uncheckedBoxMatch) {
      const lineIdx = i;
      parsedElements.push(
        <div key={`chk-${i}`} className="flex items-start gap-2.5 my-1.5 cursor-pointer" onClick={() => onToggleCheckbox?.(lineIdx)}>
          <div className="w-4.5 h-4.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center shrink-0 mt-0.5" />
          <span className="text-zinc-700 dark:text-zinc-300 select-none">{parseInlineStyles(uncheckedBoxMatch[1])}</span>
        </div>
      );
      continue;
    }

    // Bullet lists
    if (line.startsWith('- ') || line.startsWith('* ')) {
      parsedElements.push(
        <div key={`li-${i}`} className="flex items-start gap-2.5 my-1.5 pl-2">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0 mt-2" />
          <span className="text-zinc-700 dark:text-zinc-300">{parseInlineStyles(line.substring(2))}</span>
        </div>
      );
      continue;
    }

    // Paragraph (default)
    if (line.trim() === '') {
      parsedElements.push(<div key={`empty-${i}`} className="h-2" />);
    } else {
      parsedElements.push(
        <p key={`p-${i}`} className="my-1.5 leading-relaxed text-zinc-700 dark:text-zinc-300">
          {parseInlineStyles(line)}
        </p>
      );
    }
  }

  return (
    <div className={`prose max-w-none break-words leading-relaxed text-sm select-text
      ${isRead ? 'font-serif text-base text-[#3C2E1D]' : 'font-sans'}`}>
      {parsedElements}
    </div>
  );
}

export default function MarkdownEditor({ content, onChange, isDark, isRead, textareaId = 'digital-note-textarea' }: MarkdownEditorProps) {
  const [editorMode, setEditorMode] = useState<'edit' | 'preview' | 'split'>('split');
  const [fullscreen, setFullscreen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Formatting insert triggers
  const insertFormatting = (type: 'bold' | 'italic' | 'heading' | 'bullet' | 'checkbox' | 'code' | 'quote' | 'rule') => {
    const textarea = textareaRef.current || document.getElementById(textareaId) as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selection = text.substring(start, end);

    let insertedText = '';
    let cursorOffset = 0;

    switch (type) {
      case 'bold':
        insertedText = `**${selection || 'bold text'}**`;
        cursorOffset = selection ? insertedText.length : 11;
        break;
      case 'italic':
        insertedText = `*${selection || 'italic text'}*`;
        cursorOffset = selection ? insertedText.length : 12;
        break;
      case 'heading':
        insertedText = `\n## ${selection || 'Heading'}\n`;
        cursorOffset = insertedText.length;
        break;
      case 'bullet':
        insertedText = `\n- ${selection || 'List Item'}`;
        cursorOffset = insertedText.length;
        break;
      case 'checkbox':
        insertedText = `\n- [ ] ${selection || 'Checklist Item'}`;
        cursorOffset = insertedText.length;
        break;
      case 'code':
        insertedText = selection ? `\`${selection}\`` : '`code`';
        cursorOffset = insertedText.length;
        break;
      case 'quote':
        insertedText = `\n> ${selection || 'Blockquote'}\n`;
        cursorOffset = insertedText.length;
        break;
      case 'rule':
        insertedText = `\n---\n`;
        cursorOffset = insertedText.length;
        break;
    }

    const newContent = text.substring(0, start) + insertedText + text.substring(end);
    onChange(newContent);

    // Refocus with customized selection bounds
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
    }, 50);
  };

  // Toggle checklist checkboxes directly from inside the live preview
  const handleTogglePreviewCheckbox = (lineIndex: number) => {
    const lines = content.split('\n');
    const targetLine = lines[lineIndex];
    if (!targetLine) return;

    if (targetLine.match(/^-\s+\[(x|X)\]\s+(.*)/)) {
      lines[lineIndex] = targetLine.replace(/^-\s+\[(x|X)\]/, '- [ ]');
    } else if (targetLine.match(/^-\s+\[\s*\]\s+(.*)/)) {
      lines[lineIndex] = targetLine.replace(/^-\s+\[\s*\]/, '- [x]');
    }

    onChange(lines.join('\n'));
  };

  return (
    <div className={`flex flex-col flex-1 rounded-2xl overflow-hidden border transition-all duration-300
      ${fullscreen ? 'fixed inset-4 z-50 shadow-2xl bg-[#FAF9F6] dark:bg-zinc-950' : 'relative h-full'}
      ${isDark ? 'border-zinc-800' : 'border-zinc-150 bg-white/40'}`}
    >
      {/* Editor top panel bar */}
      <div className={`px-4 py-2.5 border-b flex justify-between items-center flex-wrap gap-2
        ${isDark ? 'bg-zinc-900/60 border-zinc-800' : 'bg-zinc-50/50 border-zinc-150'}`}>
        
        {/* Markdown Action Utilities */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => insertFormatting('heading')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Heading"
          >
            <Heading className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertFormatting('bold')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertFormatting('italic')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <span className="h-4 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-1" />
          <button
            onClick={() => insertFormatting('bullet')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertFormatting('checkbox')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Checklist Item"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
          <span className="h-4 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-1" />
          <button
            onClick={() => insertFormatting('code')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Inline Code"
          >
            <Code className="w-4 h-4" />
          </button>
          <button
            onClick={() => insertFormatting('quote')}
            className="p-1.5 text-zinc-500 hover:text-brand-500 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-all"
            title="Blockquote"
          >
            <Quote className="w-4 h-4" />
          </button>
        </div>

        {/* Presentation and Mode Toggles */}
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          <div className="flex bg-zinc-100 dark:bg-zinc-900 rounded-lg p-0.5">
            <button
              onClick={() => setEditorMode('edit')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all
                ${editorMode === 'edit'
                  ? 'bg-white dark:bg-zinc-800 text-brand-500 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'}`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editor</span>
            </button>
            <button
              onClick={() => setEditorMode('preview')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all
                ${editorMode === 'preview'
                  ? 'bg-white dark:bg-zinc-800 text-brand-500 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'}`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
            <button
              onClick={() => setEditorMode('split')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-all
                ${editorMode === 'split'
                  ? 'bg-white dark:bg-zinc-800 text-brand-500 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'}`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Split</span>
            </button>
          </div>

          <button
            onClick={() => setFullscreen(!fullscreen)}
            className="p-1.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 rounded-lg cursor-pointer"
            title="Toggle Fullscreen"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

      </div>

      {/* Pane Content Layout */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative select-text">
        {/* Editor Pane */}
        {(editorMode === 'edit' || (editorMode === 'split')) && (
          <div className={`flex-1 flex flex-col h-full min-w-0
            ${editorMode === 'split' ? 'border-r border-zinc-150 dark:border-zinc-800/80' : ''}`}
          >
            <textarea
              ref={textareaRef}
              id={textareaId}
              value={content}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Start drafting thoughts using rich Markdown headers, checkboxes, lists, and quotes..."
              className={`flex-1 w-full p-6 bg-transparent resize-none border-0 outline-none leading-relaxed text-sm focus:ring-0
                ${isRead ? 'font-serif text-base text-[#3C2E1D]' : 'font-sans text-zinc-700 dark:text-zinc-200'}`}
            />
          </div>
        )}

        {/* Live Preview Pane */}
        {(editorMode === 'preview' || (editorMode === 'split')) && (
          <div className="flex-1 overflow-y-auto p-6 h-full min-w-0 bg-zinc-50/10 dark:bg-black/5 select-text">
            <MarkdownPreview
              content={content}
              isRead={isRead}
              isDark={isDark}
              onToggleCheckbox={handleTogglePreviewCheckbox}
            />
          </div>
        )}
      </div>

    </div>
  );
}
