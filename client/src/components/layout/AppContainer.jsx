function AppContainer({ children, className = '' }) {
  return <div className={`flex min-h-screen flex-col ${className}`.trim()}>{children}</div>
}

export default AppContainer
