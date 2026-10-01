import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react'
import { useEffect } from 'react'
import { t } from '../../lang/bn.js'
import { formatNumber } from '../../lib/format.js'

/**
 * TipTap editor producing HTML (sanitized again on the server).
 * toolbar="full": description, bio. toolbar="basic": payment-form header
 * (bold, italic, lists, link only, matching the server's allowed tags).
 */
export default function RichTextEditor({ id, value, onChange, toolbar = 'full', maxChars, ...ariaProps }) {
  const full = toolbar === 'full'

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: full ? { levels: [2, 3] } : false,
        blockquote: full ? {} : false,
        underline: full ? {} : false,
        strike: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      }),
    ],
    content: value || '',
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? '' : current.getHTML()),
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-multiline': 'true',
        class: 'prose-govjob min-h-40 px-3 py-2.5 focus:outline-hidden',
        ...Object.fromEntries(Object.entries(ariaProps).filter(([, attribute]) => attribute !== undefined)),
      },
    },
  })

  // Follow external value changes such as a form reset after data loads
  useEffect(() => {
    if (!editor) return
    const current = editor.isEmpty ? '' : editor.getHTML()
    if ((value || '') !== current) editor.commands.setContent(value || '', { emitUpdate: false })
  }, [editor, value])

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current
        ? {
            bold: current.isActive('bold'),
            italic: current.isActive('italic'),
            underline: current.isActive('underline'),
            h2: current.isActive('heading', { level: 2 }),
            h3: current.isActive('heading', { level: 3 }),
            bullet: current.isActive('bulletList'),
            ordered: current.isActive('orderedList'),
            quote: current.isActive('blockquote'),
            link: current.isActive('link'),
            canUndo: current.can().undo(),
            canRedo: current.can().redo(),
            chars: current.getText().trim().length,
          }
        : null,
  })

  if (!editor || !state) return null

  const chain = () => editor.chain().focus()

  function setLink() {
    const previous = editor.getAttributes('link').href ?? 'https://'
    const href = window.prompt(t('editor.linkPrompt'), previous)
    if (href === null) return
    if (href.trim() === '' || href.trim() === 'https://') chain().extendMarkRange('link').unsetLink().run()
    else chain().extendMarkRange('link').setLink({ href: href.trim() }).run()
  }

  const tools = [
    { label: 'editor.bold', icon: Bold, active: state.bold, run: () => chain().toggleBold().run() },
    { label: 'editor.italic', icon: Italic, active: state.italic, run: () => chain().toggleItalic().run() },
    full && { label: 'editor.underline', icon: Underline, active: state.underline, run: () => chain().toggleUnderline().run() },
    full && { label: 'editor.heading2', icon: Heading2, active: state.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    full && { label: 'editor.heading3', icon: Heading3, active: state.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
    { label: 'editor.bulletList', icon: List, active: state.bullet, run: () => chain().toggleBulletList().run() },
    { label: 'editor.orderedList', icon: ListOrdered, active: state.ordered, run: () => chain().toggleOrderedList().run() },
    full && { label: 'editor.quote', icon: Quote, active: state.quote, run: () => chain().toggleBlockquote().run() },
    { label: 'editor.link', icon: LinkIcon, active: state.link, run: setLink },
    state.link && { label: 'editor.unlink', icon: Unlink, run: () => chain().extendMarkRange('link').unsetLink().run() },
    { label: 'editor.undo', icon: Undo2, disabled: !state.canUndo, run: () => chain().undo().run() },
    { label: 'editor.redo', icon: Redo2, disabled: !state.canRedo, run: () => chain().redo().run() },
  ].filter(Boolean)

  const invalid = ariaProps['aria-invalid'] === true
  const overLimit = maxChars && state.chars > maxChars

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-surface focus-within:ring-3 ${
        invalid || overLimit
          ? 'border-danger focus-within:ring-danger/30'
          : 'border-line-strong focus-within:border-secondary-400 focus-within:ring-secondary-400/30'
      }`}
    >
      <div role="toolbar" aria-controls={id} className="flex flex-wrap gap-0.5 border-b border-line bg-surface-2 p-1">
        {tools.map(({ label, icon: Icon, active, disabled, run }) => (
          <button
            key={label}
            type="button"
            title={t(label)}
            aria-label={t(label)}
            aria-pressed={active === undefined ? undefined : active}
            disabled={disabled}
            // Keep focus and the text selection in the editor while clicking the toolbar
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
            className={`grid size-11 place-items-center rounded-lg transition-colors disabled:opacity-40 ${
              active ? 'bg-primary-900 text-primary-400' : 'text-fg-2 hover:bg-white/5 hover:text-fg'
            }`}
          >
            <Icon className="size-5" aria-hidden="true" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      {maxChars && (
        <p className={`border-t border-line px-3 py-1.5 text-right text-sm ${overLimit ? 'text-danger' : 'text-fg-muted'}`}>
          {t('editor.characters', { count: formatNumber(state.chars, { latin: true }), max: formatNumber(maxChars, { latin: true }) })}
        </p>
      )}
    </div>
  )
}
