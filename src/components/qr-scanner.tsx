"use client"

import * as React from "react"
import { Camera, Loader2, RefreshCw, SwitchCamera } from "lucide-react"

const CAMERA_STORAGE_KEY = "hinthar.checkin.cameraDeviceId"

export type QrScannerHandle = {
  resetScanLock: () => void
  lockScan: () => void
}

async function listVideoInputs(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return []
  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices.filter((d) => d.kind === "videoinput" && d.deviceId)
}

function cameraLabel(device: MediaDeviceInfo, index: number): string {
  const label = device.label.trim()
  return label || `Camera ${index + 1}`
}

function getUserMediaWithTimeout(
  constraints: MediaStreamConstraints,
  ms = 6000
): Promise<MediaStream> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Camera timed out (6s)."))
    }, ms)

    navigator.mediaDevices
      .getUserMedia(constraints)
      .then((stream) => {
        clearTimeout(timer)
        resolve(stream)
      })
      .catch((err) => {
        clearTimeout(timer)
        reject(err)
      })
  })
}

export const QrScanner = React.forwardRef<
  QrScannerHandle,
  { onScan: (token: string) => void }
>(({ onScan }, ref) => {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const animRef = React.useRef<number | null>(null)
  const onScanRef = React.useRef(onScan)
  const scanLockedRef = React.useRef(false)
  const lastDecodeAtRef = React.useRef(0)

  const [deviceId, setDeviceId] = React.useState("")
  const [activeId, setActiveId] = React.useState("")
  const [cameras, setCameras] = React.useState<MediaDeviceInfo[]>([])
  const [active, setActive] = React.useState(false)
  const [statusText, setStatusText] = React.useState("Starting camera...")
  const [error, setError] = React.useState<string | null>(null)
  const [aspect, setAspect] = React.useState(4 / 3)

  const syncAspect = React.useCallback(() => {
    const video = videoRef.current
    if (!video?.videoWidth || !video.videoHeight) return
    setAspect(video.videoWidth / video.videoHeight)
  }, [])

  React.useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  React.useImperativeHandle(
    ref,
    () => ({
      resetScanLock: () => {
        scanLockedRef.current = false
      },
      lockScan: () => {
        scanLockedRef.current = true
      },
    }),
    []
  )

  const stopCamera = React.useCallback(() => {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current)
      animRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setActive(false)
  }, [])

  const startCamera = React.useCallback(
    async (preferredDeviceId?: string) => {
      stopCamera()
      setError(null)
      setStatusText("1/3 Requesting camera permission...")

      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Browser blocked camera API. Ensure URL starts with https://")
        return
      }

      try {
        const { default: jsQR } = await import("jsqr")
        setStatusText("2/3 Opening camera lens...")

        let stream: MediaStream
        if (preferredDeviceId) {
          try {
            stream = await getUserMediaWithTimeout({
              video: { deviceId: { exact: preferredDeviceId } },
              audio: false,
            })
          } catch {
            localStorage.removeItem(CAMERA_STORAGE_KEY)
            stream = await getUserMediaWithTimeout({
              video: { facingMode: "environment" },
              audio: false,
            })
          }
        } else {
          try {
            stream = await getUserMediaWithTimeout({
              video: { facingMode: "environment" },
              audio: false,
            })
          } catch {
            stream = await getUserMediaWithTimeout({
              video: true,
              audio: false,
            })
          }
        }

        streamRef.current = stream
        setStatusText("3/3 Starting video feed...")

        const listed = await listVideoInputs()
        setCameras(listed)
        const liveId = stream.getVideoTracks()[0]?.getSettings().deviceId
        if (liveId) {
          setActiveId(liveId)
          try {
            localStorage.setItem(CAMERA_STORAGE_KEY, liveId)
          } catch {
            /* ignore */
          }
        }

        const video = videoRef.current
        if (!video) return

        video.srcObject = stream
        video.setAttribute("playsinline", "true")
        video.muted = true

        await video.play()
        syncAspect()
        setActive(true)
        setError(null)

        const DECODE_INTERVAL_MS = 125
        const MAX_DECODE_WIDTH = 320

        const scanLoop = () => {
          animRef.current = requestAnimationFrame(scanLoop)
          if (scanLockedRef.current || document.hidden) return

          const now = performance.now()
          if (now - lastDecodeAtRef.current < DECODE_INTERVAL_MS) return

          const v = videoRef.current
          const canvas = canvasRef.current
          if (!v || !canvas || v.readyState < 2) return

          const ctx = canvas.getContext("2d", { willReadFrequently: true })
          if (!ctx) return

          lastDecodeAtRef.current = now
          const scale = Math.min(1, MAX_DECODE_WIDTH / Math.max(v.videoWidth, 1))
          const w = Math.max(1, Math.floor(v.videoWidth * scale))
          const h = Math.max(1, Math.floor(v.videoHeight * scale))
          canvas.width = w
          canvas.height = h
          ctx.drawImage(v, 0, 0, w, h)
          const imageData = ctx.getImageData(0, 0, w, h)
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          })
          if (code && !scanLockedRef.current) {
            scanLockedRef.current = true
            onScanRef.current(code.data)
          }
        }

        scanLoop()
      } catch (err: unknown) {
        stopCamera()
        const msg =
          err instanceof Error
            ? `${err.name}: ${err.message}`
            : "Camera access denied or unavailable."
        setError(msg)
      }
    },
    [stopCamera, syncAspect]
  )

  React.useEffect(() => {
    let saved = ""
    try {
      saved = localStorage.getItem(CAMERA_STORAGE_KEY) ?? ""
      setDeviceId(saved)
    } catch {
      /* ignore */
    }
    void startCamera(saved || undefined)
    return () => stopCamera()
  }, [startCamera, stopCamera])

  const persistDevice = (id: string) => {
    setDeviceId(id)
    try {
      localStorage.setItem(CAMERA_STORAGE_KEY, id)
    } catch {
      /* ignore */
    }
    void startCamera(id)
  }

  const slotRef = React.useRef<HTMLDivElement>(null)
  const [frame, setFrame] = React.useState({ width: 0, height: 0 })

  React.useLayoutEffect(() => {
    const slot = slotRef.current
    if (!slot) return
    const fit = () => {
      const cw = slot.clientWidth
      const ch = slot.clientHeight
      if (cw < 8 || ch < 8) return
      let width = cw
      let height = width / aspect
      if (height > ch) {
        height = ch
        width = height * aspect
      }
      setFrame({ width: Math.round(width), height: Math.round(height) })
    }
    const observer = new ResizeObserver(fit)
    observer.observe(slot)
    fit()
    return () => observer.disconnect()
  }, [aspect])

  const selectedId = deviceId || activeId || cameras[0]?.deviceId || ""

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div
        ref={slotRef}
        className="flex min-h-[320px] w-full flex-1 items-center justify-center"
      >
        <div
          className={
            error
              ? "relative flex items-center justify-center overflow-hidden rounded-none border border-dashed border-red-400 bg-red-500/5 p-4"
              : "relative overflow-hidden rounded-none border border-zinc-200 bg-black shadow-md"
          }
          style={
            frame.width > 0
              ? { width: frame.width, height: frame.height }
              : { width: "100%", height: "360px" }
          }
        >
          {error ? (
            <div className="max-w-xs space-y-3 p-4 text-center text-sm text-red-700">
              <Camera className="mx-auto size-8" />
              <p className="text-xs leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 rounded-none bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <RefreshCw className="size-3.5" />
                Retry Camera
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                onLoadedMetadata={syncAspect}
                className="absolute inset-0 size-full object-contain"
                playsInline
                muted
                autoPlay
              />
              <canvas ref={canvasRef} className="hidden" />
              {!active && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-950/90 p-4 text-center">
                  <div className="flex size-16 items-center justify-center rounded-none border border-white/15 bg-white/5">
                    <Camera className="size-7 text-white/70" />
                  </div>
                  <div className="flex items-center gap-2 text-sm text-white/80">
                    <Loader2 className="size-3.5 animate-spin" />
                    {statusText}
                  </div>
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="mt-1 rounded-none bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    Tap to Start Camera
                  </button>
                </div>
              )}
              {active ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className="rounded-none border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.32)]"
                    style={{
                      width:
                        Math.round(Math.min(frame.width || 0, frame.height || 0) * 0.85) || "80%",
                      height:
                        Math.round(Math.min(frame.width || 0, frame.height || 0) * 0.85) || "80%",
                    }}
                  />
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      {!error && cameras.length > 1 ? (
        <div className="flex shrink-0 justify-center">
          <div className="flex w-64 items-center gap-2">
            <SwitchCamera className="size-4 shrink-0 text-zinc-500" />
            <select
              value={selectedId}
              onChange={(e) => persistDevice(e.target.value)}
              className="h-8 w-full rounded-none border border-zinc-300 bg-white px-2 text-xs"
            >
              {cameras.map((cam, i) => (
                <option key={cam.deviceId || String(i)} value={cam.deviceId}>
                  {cameraLabel(cam, i)}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : null}
    </div>
  )
})
QrScanner.displayName = "QrScanner"