import { useState } from 'react'
import Button from '../common/Button.jsx'
import TextInput from '../common/TextInput.jsx'
import { isValidUnsplashImageUrl } from '../../utils/unsplashImageUrl.js'

function ServiceImageUrlField({ id, value, onChange }) {
  const [failedPreviewUrl, setFailedPreviewUrl] = useState('')
  const validationError = value && !isValidUnsplashImageUrl(value)
    ? 'Use a direct HTTPS image URL from images.unsplash.com or plus.unsplash.com.'
    : ''
  const showPreview = Boolean(value && !validationError)

  return (
    <div className="grid gap-3">
      <TextInput
        error={validationError}
        helperText="Optional. Leave blank to use the default service image."
        id={id}
        label="Service Image URL"
        onChange={(event) => onChange(event.target.value)}
        type="url"
        value={value}
      />
      {value && (
        <Button
          className="justify-self-start"
          onClick={() => onChange('')}
          size="small"
          type="button"
          variant="outline"
        >
          Remove image
        </Button>
      )}
      {showPreview && (
        failedPreviewUrl === value ? (
          <p className="type-helper" role="status">Image preview could not be loaded.</p>
        ) : (
          <img
            alt="Service image preview"
            className="h-28 w-full max-w-xs rounded-lg border border-border object-cover"
            decoding="async"
            loading="lazy"
            onError={() => setFailedPreviewUrl(value)}
            src={value}
          />
        )
      )}
    </div>
  )
}

export default ServiceImageUrlField
