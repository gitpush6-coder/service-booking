function Divider({ className = '', ...props }) {
  return <hr className={`ui-divider ${className}`.trim()} {...props} />
}

export default Divider
