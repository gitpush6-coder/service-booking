function Skeleton({ className = '', ...props }) {
  return <div aria-hidden="true" className={`ui-skeleton ${className}`.trim()} {...props} />
}

export default Skeleton
