const variants = {
  standard: '',
  service: '',
  category: 'ui-card--category',
  summary: 'ui-card--summary',
}

function Card({ variant = 'standard', className = '', as: Element = 'div', children, ...props }) {
  const variantClass = variants[variant] ?? variants.standard

  return (
    <Element className={`ui-card ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </Element>
  )
}

export default Card
