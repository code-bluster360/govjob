import { FileText, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { t } from '../../lang/bn.js'
import { formatFileSize } from '../../lib/format.js'
import Button, { buttonClasses } from './Button.jsx'

/**
 * File picker with preview (theme.md §5.4). Rejects files over maxKb before upload
 * and reports it through onError. `file` is a newly picked File; `existingUrl` is
 * the file already on the server.
 */
export default function FileInput({
  id,
  accept,
  maxKb,
  file,
  onFileChange,
  onError,
  existingUrl,
  existingLabel,
  kind = 'image',
  previewClassName = 'aspect-video',
  ...ariaProps
}) {
  const [previewUrl, setPreviewUrl] = useState(null)
  const invalid = ariaProps['aria-invalid'] === true

  useEffect(() => {
    if (!(file instanceof File) || kind !== 'image') {
      setPreviewUrl(null)
      return undefined
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file, kind])

  function handleChange(event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return

    const types = accept?.split(',').map((type) => type.trim())
    if (types?.length && !types.includes(selected.type)) {
      onError?.(t('validation.fileType'))
      return
    }
    if (maxKb && selected.size > maxKb * 1024) {
      onError?.(t('validation.fileTooLarge', { max: formatFileSize(maxKb) }))
      return
    }

    onError?.(null)
    onFileChange(selected)
  }

  const image = kind === 'image' ? (previewUrl ?? existingUrl) : null

  return (
    <div className={`rounded-xl border-2 border-dashed bg-surface p-3 ${invalid ? 'border-danger' : 'border-line-strong'}`}>
      {image && <img src={image} alt="" className={`mb-3 w-full rounded-lg bg-surface-2 object-cover ${previewClassName}`} />}

      {kind !== 'image' && (file || existingUrl) && (
        <p className="mb-3 flex items-center gap-2 text-fg-2">
          <FileText className="size-5 shrink-0" aria-hidden="true" />
          {file ? (
            <span className="truncate">{file.name}</span>
          ) : (
            <a href={existingUrl} target="_blank" rel="noopener noreferrer" className="text-primary-400 underline">
              {existingLabel}
            </a>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input id={id} type="file" accept={accept} className="peer sr-only" onChange={handleChange} {...ariaProps} />
        <label
          htmlFor={id}
          className={buttonClasses({
            variant: 'secondary',
            size: 'sm',
            className: 'cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-secondary-400',
          })}
        >
          <Upload className="size-5" aria-hidden="true" />
          {file || existingUrl ? t('upload.change') : t('upload.choose')}
        </label>
        {file && (
          <Button variant="ghost" size="sm" onClick={() => onFileChange(null)}>
            {t('common.remove')}
          </Button>
        )}
        {maxKb && <span className="text-sm text-fg-muted">{t('upload.maxSize', { max: formatFileSize(maxKb) })}</span>}
      </div>
    </div>
  )
}
