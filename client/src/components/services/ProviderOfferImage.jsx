import { useState } from 'react'
import ServiceImage from './ServiceImage.jsx'
import { isValidUnsplashImageUrl } from '../../utils/unsplashImageUrl.js'

function ProviderOfferImage({ imageUrl, serviceName, serviceId, categoryId, businessName }) {
  const [failedImageUrl, setFailedImageUrl] = useState('')
  const showImage = isValidUnsplashImageUrl(imageUrl) && failedImageUrl !== imageUrl

  return (
    <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-soft-background">
      {showImage ? (
        <img
          alt={`${serviceName} offered by ${businessName}`}
          className="h-full w-full object-cover"
          decoding="async"
          loading="lazy"
          onError={() => setFailedImageUrl(imageUrl)}
          src={imageUrl}
        />
      ) : (
        <ServiceImage
          alt={`${serviceName} service image`}
          categoryId={categoryId}
          className="h-full w-full"
          iconSize={30}
          serviceId={serviceId}
        />
      )}
    </div>
  )
}

export default ProviderOfferImage
