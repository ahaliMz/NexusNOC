import { useState, useEffect } from 'react'

export const useAsync = <T,>(
  asyncFunction: () => Promise<T>,
  immediate = true
) => {
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)

  const execute = async () => {
    setStatus('pending')
    setData(null)
    setError(null)
    try {
      const result = await asyncFunction()
      setData(result)
      setStatus('success')
      return result
    } catch (error) {
      setError(error as Error)
      setStatus('error')
    }
  }

  useEffect(() => {
    if (immediate) {
      execute()
    }
  }, [])

  return { execute, status, data, error }
}
