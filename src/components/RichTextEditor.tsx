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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface RichTextEditorProps {
  initialContent: string;
  editable: boolean;
  onChange: (html: string) => void;
}

export function RichTextEditor({ initialContent, editable, onChange }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: 'Begin writing your thoughts here…',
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

  const activeBlock = editor?.isActive('heading', { level: 1 })
    ? 'h1'
    : editor?.isActive('heading', { level: 2 })
      ? 'h2'
      : editor?.isActive('heading', { level: 3 })
        ? 'h3'
        : 'paragraph';

  const activeList = editor?.isActive('bulletList')
    ? 'bullet'
    : editor?.isActive('orderedList')
      ? 'ordered'
      : '';

  return (
    <div className="flex flex-col">
      {/* Sticky Formatting Ribbon */}
      <div className="sticky top-14 z-20 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[820px] flex-wrap items-center gap-1.5 px-4 py-2 sm:px-6">
          {editable ? (
            <>
              {/* Text hierarchy */}
              <ToggleGroup
                type="single"
                size="sm"
                animated={false}
                value={activeBlock}
                onValueChange={(val) => {
                  if (!editor || !val) return;
                  if (val === 'paragraph') editor.chain().focus().setParagraph().run();
                  else if (val === 'h1') editor.chain().focus().toggleHeading({ level: 1 }).run();
                  else if (val === 'h2') editor.chain().focus().toggleHeading({ level: 2 }).run();
                  else if (val === 'h3') editor.chain().focus().toggleHeading({ level: 3 }).run();
                }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem
                      value="paragraph"
                      aria-label="Normal text"
                      disabled={!editor}
                      onMouseDown={(e) => e.preventDefault()}
                      className="h-7 px-2"
                    >
                      <Pilcrow className="size-3.5" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>Normal text</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem
                      value="h1"
                      aria-label="Heading 1"
                      disabled={!editor}
                      onMouseDown={(e) => e.preventDefault()}
                      className="h-7 px-2"
                    >
                      <Heading1 className="size-3.5" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>Heading 1</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem
                      value="h2"
                      aria-label="Heading 2"
                      disabled={!editor}
                      onMouseDown={(e) => e.preventDefault()}
                      className="h-7 px-2"
                    >
                      <Heading2 className="size-3.5" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>Heading 2</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem
                      value="h3"
                      aria-label="Heading 3"
                      disabled={!editor}
                      onMouseDown={(e) => e.preventDefault()}
                      className="h-7 px-2"
                    >
                      <Heading3 className="size-3.5" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>Heading 3</TooltipContent>
                </Tooltip>
              </ToggleGroup>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              {/* Inline marks */}
              <div className="flex items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Toggle
                      size="sm"
                      aria-label="Bold"
                      disabled={!editor}
                      pressed={Boolean(editor?.isActive('bold'))}
                      onMouseDown={(e) => e.preventDefault()}
                      onPressedChange={() => editor?.chain().focus().toggleBold().run()}
                      className="h-7 w-7 px-0"
                    >
                      <Bold className="size-3.5" />
                    </Toggle>
                  </TooltipTrigger>
                  <TooltipContent className="flex items-center gap-1.5">
                    <span>Bold</span>
                    <Kbd className="text-[10px]">⌘B</Kbd>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Toggle
                      size="sm"
                      aria-label="Italic"
                      disabled={!editor}
                      pressed={Boolean(editor?.isActive('italic'))}
                      onMouseDown={(e) => e.preventDefault()}
                      onPressedChange={() => editor?.chain().focus().toggleItalic().run()}
                      className="h-7 w-7 px-0"
                    >
                      <Italic className="size-3.5" />
                    </Toggle>
                  </TooltipTrigger>
                  <TooltipContent className="flex items-center gap-1.5">
                    <span>Italic</span>
                    <Kbd className="text-[10px]">⌘I</Kbd>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Toggle
                      size="sm"
                      aria-label="Underline"
                      disabled={!editor}
                      pressed={Boolean(editor?.isActive('underline'))}
                      onMouseDown={(e) => e.preventDefault()}
                      onPressedChange={() => editor?.chain().focus().toggleUnderline().run()}
                      className="h-7 w-7 px-0"
                    >
                      <UnderlineIcon className="size-3.5" />
                    </Toggle>
                  </TooltipTrigger>
                  <TooltipContent className="flex items-center gap-1.5">
                    <span>Underline</span>
                    <Kbd className="text-[10px]">⌘U</Kbd>
                  </TooltipContent>
                </Tooltip>
              </div>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              {/* Lists */}
              <ToggleGroup
                type="single"
                size="sm"
                animated={false}
                value={activeList}
                onValueChange={(val) => {
                  if (!editor) return;
                  if (val === 'bullet') editor.chain().focus().toggleBulletList().run();
                  else if (val === 'ordered') editor.chain().focus().toggleOrderedList().run();
                  else if (editor.isActive('bulletList'))
                    editor.chain().focus().toggleBulletList().run();
                  else if (editor.isActive('orderedList'))
                    editor.chain().focus().toggleOrderedList().run();
                }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem
                      value="bullet"
                      aria-label="Bulleted list"
                      disabled={!editor}
                      onMouseDown={(e) => e.preventDefault()}
                      className="h-7 px-2"
                    >
                      <List className="size-3.5" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>Bulleted list</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem
                      value="ordered"
                      aria-label="Numbered list"
                      disabled={!editor}
                      onMouseDown={(e) => e.preventDefault()}
                      className="h-7 px-2"
                    >
                      <ListOrdered className="size-3.5" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>Numbered list</TooltipContent>
                </Tooltip>
              </ToggleGroup>

              <Separator orientation="vertical" className="mx-0.5 h-5" />

              {/* History */}
              <div className="flex items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Undo"
                      disabled={!editor || !editor.can().undo()}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        editor?.chain().focus().undo().run();
                      }}
                    >
                      <Undo2 className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="flex items-center gap-1.5">
                    <span>Undo</span>
                    <Kbd className="text-[10px]">⌘Z</Kbd>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Redo"
                      disabled={!editor || !editor.can().redo()}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        editor?.chain().focus().redo().run();
                      }}
                    >
                      <Redo2 className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="flex items-center gap-1.5">
                    <span>Redo</span>
                    <Kbd className="text-[10px]">⇧⌘Z</Kbd>
                  </TooltipContent>
                </Tooltip>
              </div>
            </>
          ) : (
            <Alert className="border-warning/30 bg-warning/10 py-2">
              <Eye className="size-4 text-warning" />
              <AlertDescription className="text-xs text-foreground">
                View-only mode — you can read this shared document, while only the owner or editors
                can make changes.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>

      {/* Tactile Editorial Paper Sheet */}
      <div className="mx-auto w-full max-w-[820px] px-4 py-8 sm:px-6 sm:py-10">
        <div className="min-h-[680px] rounded-lg border border-border/90 bg-card px-7 py-10 shadow-sm sm:px-14 sm:py-12">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
