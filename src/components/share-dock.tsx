import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

/** Tombol menempel di ponsel; disembunyikan saat formulirnya sudah terlihat. */
export function ShareDock() {
  const [formVisible, setFormVisible] = useState(false)

  useEffect(() => {
    const form = document.getElementById("bagikan")
    if (!form) return
    const observer = new IntersectionObserver(([entry]) =>
      setFormVisible(Boolean(entry?.isIntersecting)),
    )
    observer.observe(form)
    return () => observer.disconnect()
  }, [])

  if (formVisible) return null
  return (
    <div className="fixed inset-x-0 bottom-0 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] min-[760px]:hidden">
      <Button asChild className="h-13 w-full rounded-xl text-base font-extrabold">
        <a href="#bagikan">Bagikan key kamu</a>
      </Button>
    </div>
  )
}
