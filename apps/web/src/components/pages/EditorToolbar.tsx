import { useRef, type ReactNode } from 'react'
import { useEditorState, type Editor } from '@tiptap/react'
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Strikethrough,
  Code,
  CodeXml,
  Quote,
  Minus,
  List,
  ListOrdered,
  Link,
  ImagePlus,
  Table,
  Rows3,
  Columns3,
  Trash2,
  Undo2,
  Redo2,
  Maximize,
  Minimize,
  ChevronDown,
  Plus,
  Highlighter,
  Baseline,
  RemoveFormatting,
  type LucideIcon,
} from 'lucide-react'

import { CODE_LANGUAGES } from '@/lib/wiki-extensions'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

function ToolButton({
  label,
  icon: Icon,
  active,
  disabled,
  onClick,
}: {
  label: string
  icon: LucideIcon
  active?: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant={active ? 'secondary' : 'ghost'}
          className="size-8 shrink-0"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClick}
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function ToolGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 items-center gap-0.5 border-r pr-1 last:border-r-0 last:pr-0"
    >
      {children}
    </div>
  )
}

function ToolMenu({
  label,
  icon: Icon,
  editor,
  disabled,
  showLabel,
  items,
}: {
  label: string
  icon: LucideIcon
  editor: Editor | null
  disabled: boolean
  showLabel?: boolean
  items: {
    label: string
    icon: LucideIcon
    run: () => void
    active?: boolean
    destructive?: boolean
  }[]
}) {
  const executed = useRef(false)
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) executed.current = false
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={label}
              disabled={disabled}
              className={showLabel ? 'h-8 gap-1 px-2' : 'size-8 p-0'}
            >
              <Icon />
              {showLabel && (
                <>
                  <span>{label}</span>
                  <ChevronDown className="!size-3" />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        align="start"
        className="w-48"
        onCloseAutoFocus={(event) => {
          if (executed.current) {
            event.preventDefault()
            editor?.commands.focus()
          }
        }}
      >
        {items.map(({ label, icon: ItemIcon, run, active, destructive }) => (
          <DropdownMenuItem
            key={label}
            disabled={disabled}
            className={destructive ? 'text-destructive' : active ? 'bg-accent' : ''}
            onSelect={() => {
              executed.current = true
              run()
            }}
          >
            <ItemIcon />
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ColorTool({
  label,
  icon: Icon,
  color,
  disabled,
  onChange,
}: {
  label: string
  icon: LucideIcon
  color: string
  disabled: boolean
  onChange: (color: string) => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <label
          className={`relative flex size-8 items-center justify-center rounded-md hover:bg-accent focus-within:ring-2 focus-within:ring-ring ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
        >
          <Icon className="size-4" aria-hidden="true" />
          <span
            className="absolute bottom-1 h-0.5 w-4 rounded"
            style={{ backgroundColor: color }}
          />
          <input
            type="color"
            aria-label={label}
            value={color}
            disabled={disabled}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function EditorToolbar({
  editor,
  disabled,
  uploading,
  fullscreen,
  onFullscreen,
  onLink,
  onImage,
}: {
  editor: Editor | null
  disabled: boolean
  uploading: boolean
  fullscreen: boolean
  onFullscreen: () => void
  onLink: () => void
  onImage: () => void
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
      heading: editor?.getAttributes('heading').level ?? 0,
      bold: editor?.isActive('bold'),
      italic: editor?.isActive('italic'),
      strike: editor?.isActive('strike'),
      inlineCode: editor?.isActive('code'),
      bullet: editor?.isActive('bulletList'),
      ordered: editor?.isActive('orderedList'),
      quote: editor?.isActive('blockquote'),
      code: editor?.isActive('codeBlock'),
      language: editor?.getAttributes('codeBlock').language ?? 'plaintext',
      table: editor?.isActive('table'),
      link: editor?.isActive('link'),
      color: editor?.getAttributes('textStyle').color || '#202124',
      highlight: editor?.getAttributes('highlight').color || '#fff59d',
      align:
        editor?.getAttributes('heading').textAlign ||
        editor?.getAttributes('paragraph').textAlign ||
        'left',
    }),
  })
  const blocked = disabled || !editor
  return (
    <TooltipProvider delayDuration={400}>
      <div
        role="toolbar"
        aria-label="Text formatting"
        className="sticky top-0 z-10 border-b bg-card"
      >
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 p-2">
          <ToolGroup label="History">
            <ToolButton
              label="Undo"
              icon={Undo2}
              disabled={blocked || !state?.undo}
              onClick={() => {
                editor?.chain().focus().undo().run()
              }}
            />
            <ToolButton
              label="Redo"
              icon={Redo2}
              disabled={blocked || !state?.redo}
              onClick={() => {
                editor?.chain().focus().redo().run()
              }}
            />
          </ToolGroup>
          <ToolGroup label="Block style">
            <select
              aria-label="Text style"
              value={state?.code ? 'code' : state?.heading ? `h${state.heading}` : 'paragraph'}
              disabled={blocked}
              className="h-8 w-28 rounded-md border bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onChange={(event) => {
                const value = event.target.value
                if (value === 'paragraph') editor?.chain().focus().setParagraph().run()
                else
                  editor
                    ?.chain()
                    .focus()
                    .setHeading({ level: Number(value.slice(1)) as 1 | 2 | 3 | 4 })
                    .run()
              }}
            >
              <option value="paragraph">Paragraph</option>
              {[1, 2, 3, 4].map((level) => (
                <option key={level} value={`h${level}`}>
                  Heading {level}
                </option>
              ))}
              {state?.code && (
                <option value="code" disabled>
                  Code block
                </option>
              )}
            </select>
          </ToolGroup>
          <ToolGroup label="Inline formatting">
            <ToolButton
              label="Bold"
              icon={Bold}
              active={Boolean(state?.bold)}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().toggleBold().run()
              }}
            />
            <ToolButton
              label="Italic"
              icon={Italic}
              active={Boolean(state?.italic)}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().toggleItalic().run()
              }}
            />
            <ToolButton
              label="Strikethrough"
              icon={Strikethrough}
              active={Boolean(state?.strike)}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().toggleStrike().run()
              }}
            />
            <ToolButton
              label="Inline code"
              icon={Code}
              active={Boolean(state?.inlineCode)}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().toggleCode().run()
              }}
            />
          </ToolGroup>
          <ToolGroup label="Colors">
            <ColorTool
              label="Text color"
              icon={Baseline}
              color={state?.color ?? '#202124'}
              disabled={blocked}
              onChange={(color) => {
                editor?.chain().focus().setColor(color).run()
              }}
            />
            <ColorTool
              label="Highlight color"
              icon={Highlighter}
              color={state?.highlight ?? '#fff59d'}
              disabled={blocked}
              onChange={(color) => {
                editor?.chain().focus().setHighlight({ color }).run()
              }}
            />
          </ToolGroup>
          <ToolGroup label="Paragraph formatting">
            <ToolMenu
              label="Text alignment"
              icon={
                state?.align === 'center'
                  ? AlignCenter
                  : state?.align === 'right'
                    ? AlignRight
                    : state?.align === 'justify'
                      ? AlignJustify
                      : AlignLeft
              }
              editor={editor}
              disabled={blocked}
              items={(
                [
                  ['left', AlignLeft],
                  ['center', AlignCenter],
                  ['right', AlignRight],
                  ['justify', AlignJustify],
                ] as const
              ).map(([align, icon]) => ({
                label: `Align ${align}`,
                icon,
                active: state?.align === align,
                run: () => {
                  editor?.chain().focus().setTextAlign(align).run()
                },
              }))}
            />
            <ToolButton
              label="Bullet list"
              icon={List}
              active={Boolean(state?.bullet)}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().toggleBulletList().run()
              }}
            />
            <ToolButton
              label="Numbered list"
              icon={ListOrdered}
              active={Boolean(state?.ordered)}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().toggleOrderedList().run()
              }}
            />
          </ToolGroup>
          <ToolGroup label="Insert content">
            <ToolMenu
              label="Insert"
              icon={Plus}
              showLabel
              editor={editor}
              disabled={blocked}
              items={[
                {
                  label: 'Quote',
                  icon: Quote,
                  active: state?.quote,
                  run: () => {
                    editor?.chain().focus().toggleBlockquote().run()
                  },
                },
                {
                  label: 'Code block',
                  icon: CodeXml,
                  active: state?.code,
                  run: () => {
                    editor?.chain().focus().toggleCodeBlock().run()
                  },
                },
                {
                  label: 'Table',
                  icon: Table,
                  run: () => {
                    editor
                      ?.chain()
                      .focus()
                      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                      .run()
                  },
                },
                {
                  label: 'Horizontal rule',
                  icon: Minus,
                  run: () => {
                    editor?.chain().focus().setHorizontalRule().run()
                  },
                },
              ]}
            />
            <ToolButton
              label={state?.link ? 'Edit link' : 'Add link'}
              icon={Link}
              active={Boolean(state?.link)}
              disabled={blocked}
              onClick={onLink}
            />
            <ToolButton
              label={uploading ? 'Uploading…' : 'Upload image'}
              icon={ImagePlus}
              disabled={blocked}
              onClick={onImage}
            />
          </ToolGroup>
          <ToolGroup label="Editor tools">
            <ToolButton
              label="Reset text style"
              icon={RemoveFormatting}
              disabled={blocked}
              onClick={() => {
                editor?.chain().focus().unsetColor().unsetHighlight().unsetTextAlign().run()
              }}
            />
            <ToolButton
              label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              icon={fullscreen ? Minimize : Maximize}
              active={fullscreen}
              disabled={blocked}
              onClick={onFullscreen}
            />
          </ToolGroup>
        </div>
        {(state?.table || state?.code) && (
          <div
            role="group"
            aria-label="Block options"
            className="flex flex-wrap items-center gap-3 border-t bg-muted/30 px-3 py-1.5 text-sm"
          >
            {state.table && (
              <ToolMenu
                label="Table options"
                icon={Table}
                showLabel
                editor={editor}
                disabled={blocked}
                items={[
                  {
                    label: 'Add row',
                    icon: Rows3,
                    run: () => {
                      editor?.chain().focus().addRowAfter().run()
                    },
                  },
                  {
                    label: 'Add column',
                    icon: Columns3,
                    run: () => {
                      editor?.chain().focus().addColumnAfter().run()
                    },
                  },
                  {
                    label: 'Remove row',
                    icon: Rows3,
                    run: () => {
                      editor?.chain().focus().deleteRow().run()
                    },
                  },
                  {
                    label: 'Remove column',
                    icon: Columns3,
                    run: () => {
                      editor?.chain().focus().deleteColumn().run()
                    },
                  },
                  {
                    label: 'Remove table',
                    icon: Trash2,
                    destructive: true,
                    run: () => {
                      editor?.chain().focus().deleteTable().run()
                    },
                  },
                ]}
              />
            )}
            {state.code && (
              <label className="flex items-center gap-2 text-muted-foreground">
                Code language
                <select
                  aria-label="Code language"
                  className="h-8 rounded-md border bg-background px-2 text-sm text-foreground"
                  value={state.language}
                  disabled={blocked}
                  onChange={(event) => {
                    editor
                      ?.chain()
                      .focus()
                      .updateAttributes('codeBlock', { language: event.target.value })
                      .run()
                  }}
                >
                  <option value="plaintext">Plain text</option>
                  {CODE_LANGUAGES.filter((language) => language !== 'plaintext').map((language) => (
                    <option key={language} value={language}>
                      {language}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
