// Encodes a plain object as multipart FormData the way Laravel reads it:
// nested keys as name[key], scalar arrays as name[], booleans as "1"/"0",
// null as "" (Laravel turns empty strings into null). Undefined keys are skipped.

export function toFormData(values, formData = new FormData(), prefix = '') {
  for (const [key, value] of Object.entries(values)) {
    const name = prefix ? `${prefix}[${key}]` : key
    append(formData, name, value)
  }

  return formData
}

function append(formData, name, value) {
  if (value === undefined) return

  if (value === null) {
    formData.append(name, '')
  } else if (value instanceof Blob) {
    formData.append(name, value)
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => {
      if (isPlainObject(item)) toFormData(item, formData, `${name}[${index}]`)
      else append(formData, `${name}[]`, item)
    })
  } else if (isPlainObject(value)) {
    toFormData(value, formData, name)
  } else if (typeof value === 'boolean') {
    formData.append(name, value ? '1' : '0')
  } else {
    formData.append(name, String(value))
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !(value instanceof Blob) && !Array.isArray(value)
}
