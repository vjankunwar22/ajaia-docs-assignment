'use client';

import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Eye,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Redo2,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';

interface RichTextEditorProps {
  initialContent: string;
  editable: boolean;
  onChange: (html: string) => void;
}

interface ToolbarButtonProps {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}

function ToolbarButton({ active, disabled, title, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => {
        // Keep focus inside the editor so selections are preserved when clicking toolbar buttons
        e.preventDefault();
        onClick();
      }}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition ${
        active
          ? 'bg-stone-900 text-white'
          : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({ initialContent, editable, onChange }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: 'Start writing your document here...',
      }),
    ],
    content: initialContent,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && editor.isEditable !== editable) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  return (
    <div className="flex flex-col">
      {/* Formatting toolbar or read-only banner */}
      <div className="sticky top-[61px] z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-2 sm:px-6">
          {editable ? (
            <>
              {/* Text hierarchy */}
              <div className="flex items-center gap-0.5 pr-1.5">
                <ToolbarButton
                  title="Normal text"
                  active={editor?.isActive('paragraph')}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().setParagraph().run()}
                >
                  <Pilcrow className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Heading 1"
                  active={editor?.isActive('heading', { level: 1 })}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                >
                  <Heading1 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Heading 2"
                  active={editor?.isActive('heading', { level: 2 })}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                >
                  <Heading2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Heading 3"
                  active={editor?.isActive('heading', { level: 3 })}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                >
                  <Heading3 className="h-4 w-4" />
                </ToolbarButton>
              </div>

              <div className="h-5 w-px bg-slate-200" />

              {/* Inline marks */}
              <div className="flex items-center gap-0.5 px-1.5">
                <ToolbarButton
                  title="Bold (Cmd/Ctrl+B)"
                  active={editor?.isActive('bold')}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                >
                  <Bold className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Italic (Cmd/Ctrl+I)"
                  active={editor?.isActive('italic')}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                >
                  <Italic className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Underline (Cmd/Ctrl+U)"
                  active={editor?.isActive('underline')}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleUnderline().run()}
                >
                  <UnderlineIcon className="h-4 w-4" />
                </ToolbarButton>
              </div>

              <div className="h-5 w-px bg-slate-200" />

              {/* Lists */}
              <div className="flex items-center gap-0.5 px-1.5">
                <ToolbarButton
                  title="Bulleted list"
                  active={editor?.isActive('bulletList')}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                >
                  <List className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Numbered list"
                  active={editor?.isActive('orderedList')}
                  disabled={!editor}
                  onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                >
                  <ListOrdered className="h-4 w-4" />
                </ToolbarButton>
              </div>

              <div className="h-5 w-px bg-slate-200" />

              {/* History */}
              <div className="flex items-center gap-0.5 pl-1.5">
                <ToolbarButton
                  title="Undo (Cmd/Ctrl+Z)"
                  disabled={!editor || !editor.can().undo()}
                  onClick={() => editor?.chain().focus().undo().run()}
                >
                  <Undo2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                  title="Redo (Cmd/Ctrl+Shift+Z)"
                  disabled={!editor || !editor.can().redo()}
                  onClick={() => editor?.chain().focus().redo().run()}
                >
                  <Redo2 className="h-4 w-4" />
                </ToolbarButton>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 py-1 text-xs font-medium text-amber-800">
              <Eye className="h-4 w-4 text-amber-600" />
              <span>
                View-only mode — you can read this shared document, but only the owner or editors
                can make changes.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Centered page sheet */}
      <div className="mx-auto w-full max-w-[848px] px-4 py-8 sm:px-6">
        <div className="min-h-[640px] rounded-xl border border-slate-200/90 bg-white px-7 py-9 shadow-sm sm:px-14 sm:py-12">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
