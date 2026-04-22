// ABOUTME: Polls server health and invalidates RTK Query cache on reconnect.
// ABOUTME: Mounted once in root layout. Exposes isReachable for UI indicators.

import { useEffect, useRef, useState } from 'react'
import { SERVER_ADDRESS } from '../core/config'
import { apiSlice, TAG_TYPES } from '../core/api'
import { useAppDispatch } from '../store/hooks'

const POLL_INTERVAL = 5000

export function useServerStatus() {
  const [isReachable, setIsReachable] = useState(false)
  const wasReachable = useRef(false)
  const dispatch = useAppDispatch()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const check = async () => {
      try {
        const response = await fetch(`${SERVER_ADDRESS}/health`)
        const reachable = response.ok
        setIsReachable(reachable)

        if (reachable && !wasReachable.current) {
          dispatch(apiSlice.util.invalidateTags([...TAG_TYPES]))
        }
        wasReachable.current = reachable
      } catch {
        setIsReachable(false)
        wasReachable.current = false
      }
    }

    check()
    intervalRef.current = setInterval(check, POLL_INTERVAL)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [dispatch])

  return { isReachable }
}
