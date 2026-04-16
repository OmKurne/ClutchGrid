export function ThemeBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-noise-glow opacity-90" />
      <div className="absolute inset-0 bg-cyber-grid bg-[length:68px_68px] opacity-[0.14] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.82),transparent_92%)]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
      <div className="absolute -right-28 top-[-12rem] h-[32rem] w-[32rem] rounded-full bg-accent/16 blur-[160px]" />
      <div className="absolute left-[-10rem] top-[24rem] h-[24rem] w-[24rem] rounded-full bg-accent-soft/16 blur-[150px]" />
      <div className="absolute bottom-[-16rem] left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-accent/8 blur-[200px]" />
    </div>
  );
}

