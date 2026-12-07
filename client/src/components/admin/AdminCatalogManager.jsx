import { useEffect, useState } from 'react'
import Alert from '../common/Alert.jsx'
import Badge from '../common/Badge.jsx'
import Button from '../common/Button.jsx'
import Card from '../common/Card.jsx'
import SelectInput from '../common/SelectInput.jsx'
import TextInput from '../common/TextInput.jsx'
import TextareaInput from '../common/TextareaInput.jsx'
import AdminPagedTable from './AdminPagedTable.jsx'
import {
  createAdminCategory,
  createAdminService,
  fetchAdminCategoryOptions,
  fetchAdminCategoriesPage,
  fetchAdminServicesPage,
  setAdminCategoryActive,
  setAdminServiceActive,
  updateAdminCategory,
  updateAdminService,
} from '../../services/adminService.js'
import { formatPrice } from '../../utils/formatPrice.js'
import { getAdminErrorMessage } from '../../utils/adminErrors.js'

const categoryColumns = [
  { key: 'name', label: 'Category', render: (item) => item.name },
  { key: 'slug', label: 'Slug', render: (item) => item.slug },
  {
    key: 'sortOrder',
    label: 'Sort order',
    render: (item) => item.sortOrder,
  },
  {
    key: 'status',
    label: 'Status',
    render: (item) => (
      <Badge status={item.isActive ? 'active' : 'inactive'}>
        {item.isActive ? 'Active' : 'Inactive'}
      </Badge>
    ),
  },
]

const serviceColumns = [
  { key: 'name', label: 'Service', render: (item) => item.name },
  { key: 'slug', label: 'Slug', render: (item) => item.slug },
  { key: 'category', label: 'Category ID', render: (item) => item.categoryId },
  {
    key: 'price',
    label: 'Base price',
    render: (item) => formatPrice(item.basePrice, item.currency),
  },
  {
    key: 'duration',
    label: 'Duration',
    render: (item) => `${item.duration} min`,
  },
  {
    key: 'status',
    label: 'Status',
    render: (item) => (
      <Badge status={item.isActive ? 'active' : 'inactive'}>
        {item.isActive ? 'Active' : 'Inactive'}
      </Badge>
    ),
  },
]

function createEmptyForm(kind) {
  return kind === 'category'
    ? { name: '', slug: '', description: '', imageUrl: '', sortOrder: '0' }
    : {
      name: '',
      slug: '',
      categoryId: '',
      description: '',
      basePrice: '',
      duration: '60',
      imageUrl: '',
    }
}

function mapFormValues(kind, item) {
  if (kind === 'category') {
    return {
      name: item.name,
      slug: item.slug,
      description: item.description,
      imageUrl: item.imageUrl ?? '',
      sortOrder: String(item.sortOrder),
    }
  }

  return {
    name: item.name,
    slug: item.slug,
    categoryId: item.categoryId,
    description: item.description,
    basePrice: (item.basePrice / 100).toFixed(2),
    duration: String(item.duration),
    imageUrl: item.imageUrl ?? '',
  }
}

function validateForm(kind, values) {
  const errors = {}
  const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
  let imageIsValid = !values.imageUrl.trim()
  if (!imageIsValid) {
    try {
      const imageUrl = values.imageUrl.trim()
      imageIsValid = imageUrl.toLowerCase().startsWith('https://')
        && new URL(imageUrl).protocol === 'https:'
    } catch {
      imageIsValid = false
    }
  }

  if (values.name.trim().length < 2 || values.name.trim().length > 120) {
    errors.name = 'Enter a name between 2 and 120 characters.'
  }
  if (!values.slug.trim() || !slugPattern.test(values.slug.trim())) {
    errors.slug = 'Use lowercase letters, numbers, and single hyphens.'
  }
  if (!values.description.trim() || values.description.trim().length > 2000) {
    errors.description = 'Enter a description between 1 and 2,000 characters.'
  }
  if (!imageIsValid) errors.imageUrl = 'Use a valid HTTPS image URL or leave this blank.'

  if (kind === 'category') {
    const sortOrder = Number(values.sortOrder)
    if (!values.sortOrder.trim() || !Number.isSafeInteger(sortOrder) || sortOrder < 0) {
      errors.sortOrder = 'Enter a non-negative whole number.'
    }
  } else {
    if (!values.categoryId) errors.categoryId = 'Select a category.'
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(values.basePrice)) {
      errors.basePrice = 'Enter a non-negative price with up to 2 decimal places.'
    } else if (!Number.isSafeInteger(Math.round(Number(values.basePrice) * 100))) {
      errors.basePrice = 'Enter a smaller price.'
    }
    const duration = Number(values.duration)
    if (!Number.isSafeInteger(duration) || duration <= 0) {
      errors.duration = 'Enter a positive whole number of minutes.'
    }
  }

  return errors
}

function parseFormValues(kind, values) {
  if (kind === 'category') {
    return {
      ...values,
      name: values.name.trim(),
      slug: values.slug.trim(),
      description: values.description.trim(),
      imageUrl: values.imageUrl.trim(),
      sortOrder: Number(values.sortOrder),
    }
  }

  return {
    ...values,
    name: values.name.trim(),
    slug: values.slug.trim(),
    description: values.description.trim(),
    imageUrl: values.imageUrl.trim(),
    basePrice: Math.round(Number(values.basePrice) * 100),
    duration: Number(values.duration),
  }
}

function AdminCatalogManager({ kind }) {
  const isCategory = kind === 'category'
  const title = isCategory ? 'Categories' : 'Services'
  const fetchPage = isCategory ? fetchAdminCategoriesPage : fetchAdminServicesPage
  const columns = isCategory ? categoryColumns : serviceColumns
  const [editingItem, setEditingItem] = useState(null)
  const [formValues, setFormValues] = useState(() => createEmptyForm(kind))
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [categoryOptions, setCategoryOptions] = useState([])
  const [categoryOptionsError, setCategoryOptionsError] = useState('')
  const [categoryOptionsLoading, setCategoryOptionsLoading] = useState(false)
  const [categoryOptionsRetry, setCategoryOptionsRetry] = useState(0)
  const [formErrors, setFormErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [updatingItemId, setUpdatingItemId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (isCategory) return undefined

    let active = true
    setCategoryOptionsLoading(true)
    setCategoryOptionsError('')
    fetchAdminCategoryOptions()
      .then((options) => {
        if (active) setCategoryOptions(options)
      })
      .catch((error) => {
        if (active) setCategoryOptionsError(getAdminErrorMessage(error, 'load categories'))
      })
      .finally(() => {
        if (active) setCategoryOptionsLoading(false)
      })
    return () => {
      active = false
    }
  }, [categoryOptionsRetry, isCategory])

  const openCreateForm = () => {
    setIsFormOpen(true)
    setEditingItem(null)
    setFormValues(createEmptyForm(kind))
    setFormErrors({})
    setFormError('')
    setNotice('')
  }

  const openEditForm = (item) => {
    setIsFormOpen(true)
    setEditingItem(item)
    setFormValues(mapFormValues(kind, item))
    setFormErrors({})
    setFormError('')
    setNotice('')
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingItem(null)
    setFormErrors({})
    setFormError('')
  }

  const handleChange = (event) => {
    setFormValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setFormErrors((current) => ({ ...current, [event.target.name]: '' }))
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const errors = validateForm(kind, formValues)
    setFormErrors(errors)
    setFormError('')
    if (Object.keys(errors).length > 0) return

    setSaving(true)
    try {
      const values = parseFormValues(kind, formValues)
      if (isCategory) {
        if (editingItem) {
          await updateAdminCategory(editingItem.id, values)
        } else {
          await createAdminCategory(values)
        }
      } else if (editingItem) {
        await updateAdminService(editingItem.id, values)
      } else {
        await createAdminService(values)
      }

      setNotice(`${isCategory ? 'Category' : 'Service'} ${editingItem ? 'updated' : 'created'} successfully.`)
      closeForm()
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setFormError(getAdminErrorMessage(error, `save this ${kind}`))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (item) => {
    const nextActive = !item.isActive
    const action = nextActive ? 'activate' : 'deactivate'
    const actionLabel = nextActive ? 'Activate' : 'Deactivate'
    if (!window.confirm(`${actionLabel} "${item.name}"?`)) return

    setFormError('')
    setNotice('')
    setUpdatingItemId(item.id)
    try {
      if (isCategory) {
        await setAdminCategoryActive(item.id, nextActive)
      } else {
        await setAdminServiceActive(item.id, nextActive)
      }
      setNotice(`${isCategory ? 'Category' : 'Service'} ${action}d successfully.`)
      setRefreshKey((current) => current + 1)
    } catch (error) {
      setFormError(getAdminErrorMessage(error, `${action} this ${kind}`))
    } finally {
      setUpdatingItemId(null)
    }
  }

  const renderActions = (item) => (
    <div className="flex flex-wrap gap-2">
      <Button
        className="border-slate-200 shadow-sm hover:shadow"
        disabled={updatingItemId !== null}
        onClick={() => openEditForm(item)}
        size="small"
        variant="outline"
      >
        Edit
      </Button>
      <Button
        className="border-slate-200 shadow-sm hover:shadow"
        disabled={updatingItemId !== null}
        onClick={() => void toggleActive(item)}
        size="small"
        variant="outline"
      >
        {item.isActive ? 'Deactivate' : 'Activate'}
      </Button>
    </div>
  )

  return (
    <section aria-labelledby={`admin-${kind}-heading`}>
      <div className="mb-6 flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.14em] text-amber-700">
            Marketplace catalog
          </p>
          <h2 className="text-xl font-bold tracking-tight text-slate-900" id={`admin-${kind}-heading`}>
            {title}
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {isCategory
              ? 'Create and maintain the service categories shown in the catalog.'
              : 'Create and maintain global catalog services and their availability.'}
          </p>
        </div>
        <Button className="shrink-0 shadow-sm" onClick={openCreateForm}>
          Add {kind}
        </Button>
      </div>

      {notice && (
        <Alert className="mb-5" variant="success">
          {notice}
        </Alert>
      )}
      {formError && !isFormOpen && (
        <Alert className="mb-5" variant="error" role="alert">
          {formError}
        </Alert>
      )}

      {(!isCategory && categoryOptionsError) && (
        <Alert className="mb-5" variant="error" role="alert">
          {categoryOptionsError}
          <Button
            className="ml-3"
            onClick={() => setCategoryOptionsRetry((current) => current + 1)}
            variant="outline"
          >
            Retry
          </Button>
        </Alert>
      )}

      {isFormOpen && (
        <Card className="mb-6 overflow-hidden border-slate-200 border-l-4 border-l-amber-400 p-4 shadow-md shadow-slate-900/5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-700">
                {editingItem ? 'Update catalog record' : 'New catalog record'}
              </p>
              <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
                {editingItem ? `Edit ${kind}` : `Create ${kind}`}
              </h3>
            </div>
            <Button className="shrink-0" onClick={closeForm} variant="ghost">
              Close
            </Button>
          </div>
          {formError && (
            <Alert className="mb-4" variant="error" role="alert">
              {formError}
            </Alert>
          )}
          <form className="grid min-w-0 gap-x-5 gap-y-4 md:grid-cols-2" onSubmit={handleSubmit} noValidate>
            <TextInput
              error={formErrors.name}
              id={`${kind}-name`}
              label={isCategory ? 'Category name' : 'Service name'}
              maxLength={120}
              name="name"
              onChange={handleChange}
              required
              value={formValues.name}
            />
            <TextInput
              error={formErrors.slug}
              helperText={editingItem
                ? 'The slug is stable and cannot be changed after creation.'
                : 'Use lowercase letters, numbers, and hyphens.'}
              id={`${kind}-slug`}
              label="Slug"
              maxLength={120}
              name="slug"
              onChange={handleChange}
              readOnly={Boolean(editingItem)}
              required
              value={formValues.slug}
            />

            {isCategory ? (
              <TextInput
                error={formErrors.sortOrder}
                id="category-sort-order"
                label="Sort order"
                min="0"
                name="sortOrder"
                onChange={handleChange}
                required
                step="1"
                type="number"
                value={formValues.sortOrder}
              />
            ) : (
              <>
                <SelectInput
                  error={formErrors.categoryId}
                  id="service-category"
                  label="Category"
                  name="categoryId"
                  onChange={handleChange}
                  required
                  value={formValues.categoryId}
                >
                  <option value="">Select a category</option>
                  {categoryOptions.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}{category.isActive ? '' : ' (Inactive)'}
                    </option>
                  ))}
                </SelectInput>
                <TextInput
                  error={formErrors.basePrice}
                  helperText="Enter the catalog base price in rupees; it is saved in paise."
                  id="service-base-price"
                  label="Base price (INR)"
                  min="0"
                  name="basePrice"
                  onChange={handleChange}
                  required
                  step="0.01"
                  type="number"
                  value={formValues.basePrice}
                />
                <TextInput
                  error={formErrors.duration}
                  id="service-duration"
                  label="Duration (minutes)"
                  min="1"
                  name="duration"
                  onChange={handleChange}
                  required
                  step="1"
                  type="number"
                  value={formValues.duration}
                />
              </>
            )}

            <div className="md:col-span-2">
              <TextareaInput
                error={formErrors.description}
                id={`${kind}-description`}
                label="Description"
                maxLength={2000}
                name="description"
                onChange={handleChange}
                required
                rows={4}
                value={formValues.description}
              />
            </div>
            <div className="md:col-span-2">
              <TextInput
                error={formErrors.imageUrl}
                helperText="Optional. Must be an HTTPS URL."
                id={`${kind}-image-url`}
                label="Image URL"
                name="imageUrl"
                onChange={handleChange}
                type="url"
                value={formValues.imageUrl}
              />
            </div>
            <div className="md:col-span-2 flex flex-wrap gap-3">
              <Button
                className="shadow-sm"
                disabled={saving || (!isCategory && (categoryOptionsLoading || categoryOptions.length === 0))}
                type="submit"
              >
                {saving ? 'Saving…' : editingItem ? `Save ${kind}` : `Create ${kind}`}
              </Button>
              <Button className="border-slate-200" disabled={saving} onClick={closeForm} variant="outline">
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <AdminPagedTable
        columns={columns}
        emptyDescription={isCategory
          ? 'Create the first category to organize services.'
          : 'Create a global service to make it available in the catalog.'}
        emptyTitle={`No ${title.toLowerCase()} found`}
        fetchPage={fetchPage}
        refreshKey={refreshKey}
        renderActions={renderActions}
        searchPlaceholder={`Search ${title.toLowerCase()} by name…`}
      />
    </section>
  )
}

export default AdminCatalogManager
