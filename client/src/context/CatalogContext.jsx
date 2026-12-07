import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { fetchActiveCategories, fetchActiveServices } from '../services/catalogService.js'
import { getCatalogErrorMessage } from '../utils/catalogErrors.js'

const CatalogContext = createContext(null)

function logCatalogError(collectionName, error) {
  if (import.meta.env.DEV) {
    console.error(`[Catalog] Failed to load ${collectionName}.`, error?.code ?? 'unknown-error')
  }
}

export function CatalogProvider({ children }) {
  const [categories, setCategories] = useState([])
  const [categoryStatus, setCategoryStatus] = useState('loading')
  const [categoryError, setCategoryError] = useState('')
  const [services, setServices] = useState([])
  const [servicesStatus, setServicesStatus] = useState('loading')
  const [servicesError, setServicesError] = useState('')
  const categoryRequest = useRef(0)
  const servicesRequest = useRef(0)

  const refreshCategories = useCallback(async () => {
    const requestId = ++categoryRequest.current
    setCategoryStatus('loading')
    setCategoryError('')

    try {
      const activeCategories = await fetchActiveCategories()
      if (requestId !== categoryRequest.current) return
      setCategories(activeCategories)
      setCategoryStatus('ready')
    } catch (error) {
      if (requestId !== categoryRequest.current) return
      logCatalogError('categories', error)
      setCategoryError(getCatalogErrorMessage(error))
      setCategoryStatus('error')
    }
  }, [])

  const refreshServices = useCallback(async () => {
    const requestId = ++servicesRequest.current
    setServicesStatus('loading')
    setServicesError('')

    try {
      const activeServices = await fetchActiveServices()
      if (requestId !== servicesRequest.current) return
      setServices(activeServices)
      setServicesStatus('ready')
    } catch (error) {
      if (requestId !== servicesRequest.current) return
      logCatalogError('services', error)
      setServicesError(getCatalogErrorMessage(error))
      setServicesStatus('error')
    }
  }, [])

  useEffect(() => {
    void refreshCategories()
    void refreshServices()

    return () => {
      categoryRequest.current += 1
      servicesRequest.current += 1
    }
  }, [refreshCategories, refreshServices])

  const value = useMemo(
    () => ({
      categories,
      categoryStatus,
      categoryError,
      refreshCategories,
      services,
      servicesStatus,
      servicesError,
      refreshServices,
    }),
    [
      categories,
      categoryStatus,
      categoryError,
      refreshCategories,
      services,
      servicesStatus,
      servicesError,
      refreshServices,
    ],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const context = useContext(CatalogContext)

  if (!context) {
    throw new Error('useCatalog must be used within a CatalogProvider.')
  }

  return context
}
