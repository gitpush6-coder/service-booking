import { useState } from 'react'
import MarketplaceIcon from '../common/MarketplaceIcon.jsx'
import { getCategoryIcon } from '../../data/categories.js'
import { getServiceImage } from '../../data/serviceImages.js'

function ServiceImage({
  categoryId,
  serviceId,
  alt = '',
  className = '',
  imageClassName = 'h-full w-full object-cover',
  iconSize = 30,
}) {
  const imageUrl = getServiceImage(categoryId, serviceId)
  const [failedImageUrl, setFailedImageUrl] = useState('')

  return (
    <div className={`grid place-items-center overflow-hidden bg-soft-background ${className}`}>
      {imageUrl && failedImageUrl !== imageUrl ? (
        <img
          alt={alt}
          className={imageClassName}
          decoding="async"
          loading="lazy"
          onError={() => setFailedImageUrl(imageUrl)}
          src={imageUrl}
        />
      ) : (
        <span aria-hidden="true" className="grid size-full place-items-center text-primary">
          <MarketplaceIcon name={getCategoryIcon(categoryId)} size={iconSize} />
        </span>
      )}
    </div>
  )
}

export default ServiceImage
