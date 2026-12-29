export function AtmosphericFallback() {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden bg-[#040811]"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 50% 42%, rgba(20, 74, 112, 0.45) 0%, rgba(7, 17, 32, 0.85) 55%, rgba(3, 6, 14, 1) 100%)',
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-[45%]"
        style={{
          background:
            'linear-gradient(to top, rgba(4, 12, 24, 0.96) 0%, rgba(12, 54, 84, 0.35) 55%, transparent 100%)',
        }}
      />
      <div className="cinematic-vignette absolute inset-0" />
    </div>
  )
}
