import { useEffect, useState } from 'react'
import DefaultAvatar from './DefaultAvatar'

export default function PtImage({ src, alt = '', className = '', ...props }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => setFailed(false), [src])

  if (!src || failed) return <DefaultAvatar className={className} />
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      {...props}
    />
  )
}
