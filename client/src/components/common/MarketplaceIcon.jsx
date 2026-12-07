const iconShapes = {
  cleaning: (
    <>
      <path d="m5 19 8-8m-5 5 4 4m4-18 2 2-7 7-2-2 7-7Z" />
      <path d="M3 21h7" />
    </>
  ),
  plumbing: (
    <>
      <path d="M12 3.5S6.5 10 6.5 14a5.5 5.5 0 0 0 11 0c0-4-5.5-10.5-5.5-10.5Z" />
      <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
    </>
  ),
  electrical: <path d="M13 2 5.5 13h5L10 22l8.5-12h-5L13 2Z" />,
  cooling: (
    <>
      <path d="M12 2v20M4 6l16 12M20 6 4 18" />
      <path d="m9 4 3-2 3 2m-6 16 3 2 3-2M3 9 4 6l3-1m14 10-1 3-3 1m0-14 3 1 1 3M7 17l-3 1-1 3" />
    </>
  ),
  beauty: (
    <>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    </>
  ),
  painting: (
    <>
      <path d="M4 4h16v9H4zM8 13v7m8-7v7M8 7h8" />
      <path d="M6 20h4m4 0h4" />
    </>
  ),
  appliance: (
    <>
      <rect height="18" rx="2" width="14" x="5" y="3" />
      <path d="M5 8h14M8 5.5h.01M11 5.5h.01m-3 6.5h6v6H8z" />
    </>
  ),
  pest: (
    <>
      <path d="M12 8v9m-4-5H5m14 0h-3M8 9 6 7m10 2 2-2M8 16l-2 2m10-2 2 2" />
      <ellipse cx="12" cy="13" rx="4" ry="5" />
      <path d="M10 6a2 2 0 1 1 4 0v2h-4V6Z" />
    </>
  ),
  star: (
    <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
  ),
}

function MarketplaceIcon({ name, size = 24, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      {iconShapes[name] ?? iconShapes.beauty}
    </svg>
  )
}

export default MarketplaceIcon
