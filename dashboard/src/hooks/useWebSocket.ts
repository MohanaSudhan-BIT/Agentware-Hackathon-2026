import { useEffect, useRef, useCallback, useState } from 'react'
import { getWebSocketUrl } from '@/lib/api'
import { useUIStore } from '@/store/uiStore'

interface WSMessage {
  type: 'run_update' | 'job_update' | 'application_update' | 'trace_update' | 'stats_update'
  payload: unknown
}

export function useWebSocket(onMessage?: (msg: WSMessage) => void) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>()
  const isMountedRef = useRef(true)
  const connectRef = useRef<() => void>(() => {})
  const { addToast } = useUIStore()
  const onMessageRef = useRef(onMessage)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    onMessageRef.current = onMessage
  })

  const connect = useCallback(() => {
    if (!isMountedRef.current) return
    const ws = new WebSocket(getWebSocketUrl())
    wsRef.current = ws

    ws.onopen = () => {
      console.log('[WS] Connected')
      if (isMountedRef.current) setIsConnected(true)
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WSMessage
        onMessageRef.current?.(msg)
      } catch (e) {
        console.error('[WS] Parse error:', e)
      }
    }

    ws.onclose = () => {
      console.log('[WS] Disconnected, reconnecting...')
      if (isMountedRef.current) {
        setIsConnected(false)
        reconnectTimeoutRef.current = setTimeout(() => connectRef.current(), 3000)
      }
    }

    ws.onerror = (error) => {
      console.error('[WS] Error:', error)
      addToast({ type: 'warning', title: 'Connection lost', message: 'Reconnecting...', duration: 0 })
    }
  }, [addToast])

  useEffect(() => {
    connectRef.current = connect
  }, [connect])

  useEffect(() => {
    isMountedRef.current = true
    connect()
    return () => {
      isMountedRef.current = false
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [connect])

  const send = useCallback((data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data))
    }
  }, [])

  return { send, isConnected }
}
