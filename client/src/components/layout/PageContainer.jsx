function PageContainer({ as: Element = 'div', children, className = '', ...props }) {
  return (
    <Element className={`page-container ${className}`.trim()} {...props}>
      {children}
    </Element>
  )
}

export default PageContainer
