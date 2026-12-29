import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'

const RouterContext = createContext(null)

function readLocation() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    hash: window.location.hash || '',
  }
}

export function RouterProvider({ children }) {
  const [location, setLocation] = useState(readLocation)

  useEffect(() => {
    const onPopState = () => setLocation(readLocation())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((to, { replace = false, scrollTop = true } = {}) => {
    if (!to) return
    const targetUrl = new URL(to, window.location.origin)
    if (targetUrl.origin !== window.location.origin) {
      window.location.assign(to)
      return
    }
    const nextPath = `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`
    if (replace) {
      window.history.replaceState({}, '', nextPath)
    } else {
      window.history.pushState({}, '', nextPath)
    }
    setLocation({
      pathname: targetUrl.pathname,
      search: targetUrl.search,
      hash: targetUrl.hash,
    })
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search])

  const value = useMemo(
    () => ({
      ...location,
      searchParams,
      navigate,
    }),
    [location, searchParams, navigate]
  )

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useRouter() {
  const ctx = useContext(RouterContext)
  if (!ctx) throw new Error('useRouter debe usarse dentro de RouterProvider')
  return ctx
}

export function Link({ to, onClick, children, ...rest }) {
  const { navigate } = useRouter()

  const handleClick = (e) => {
    if (onClick) onClick(e)
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      rest.target === '_blank'
    ) {
      return
    }
    e.preventDefault()
    navigate(to)
  }

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  )
}

// oxlint-disable-next-line react/only-export-components
export function matchPath(pattern, pathname) {
  const cleanPattern = pattern.replace(/\/+$/, '') || '/'
  const cleanPath = pathname.replace(/\/+$/, '') || '/'

  const pParts = cleanPattern.split('/').filter(Boolean)
  const pathParts = cleanPath.split('/').filter(Boolean)

  if (pParts.length !== pathParts.length) return null

  const params = {}
  for (let i = 0; i < pParts.length; i += 1) {
    const p = pParts[i]
    const actual = pathParts[i]
    if (p.startsWith(':')) {
      params[p.slice(1)] = decodeURIComponent(actual)
    } else if (p !== actual) {
      return null
    }
  }
  return params
}
