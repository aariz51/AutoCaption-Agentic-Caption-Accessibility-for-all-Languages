export function PageBackground() {
  return (
    <>
      <svg
        aria-hidden
        style={{ position: "absolute", width: 0, height: 0 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="captions-grain" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.4285714626312256" stitchTiles="stitch" numOctaves={3} seed={2993} result="noise" />
          <feColorMatrix in="noise" type="luminanceToAlpha" result="alphaNoise" />
          <feComponentTransfer in="alphaNoise" result="coloredNoise">
            <feFuncA
              type="discrete"
              tableValues="0 0 0 0 0 0 0 0 0 0 0 0 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0"
            />
          </feComponentTransfer>
          <feFlood floodColor="rgba(84, 84, 84, 0.1)" result="color" />
          <feComposite operator="in" in="color" in2="coloredNoise" />
        </filter>
      </svg>

      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute left-0 top-0 h-[827px] w-full bg-center bg-cover"
          style={{ backgroundImage: "url('/images/hero-gradient-desktop.jpeg')" }}
        />
        <div
          className="absolute bottom-0 left-0 h-[827px] w-full bg-center bg-cover"
          style={{ backgroundImage: "url('/images/hero-gradient-desktop.jpeg')" }}
        />
        <div
          className="absolute inset-0"
          style={{ filter: "url(#captions-grain)" }}
        />
      </div>
    </>
  );
}
