function SectionContainer({ as: Element = 'section', children, className = '', ...props }) {
  return (
    <Element className={`section-container ${className}`.trim()} {...props}>
      {children}
    </Element>
  )
}

export default SectionContainer
