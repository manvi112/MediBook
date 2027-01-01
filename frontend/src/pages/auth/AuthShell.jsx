import { MeshGradient } from '@/components/ui/mesh-gradient';
import ThemeToggle from '@/components/layout/ThemeToggle';
import Wordmark from '@/components/common/Wordmark';

const AuthShell = ({ title, subtitle, children, footer, wide = false }) => (
  <div className="min-h-svh bg-background lg:grid lg:grid-cols-[1fr_minmax(0,45%)]">
    {/* form side */}
    <div className="flex min-h-svh flex-col px-6 py-8 sm:px-10 lg:min-h-0">
      <div className="flex items-center justify-between gap-4">
        <Wordmark />
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center py-10">
        <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-sm'}`}>
          <div className="mb-7 text-center">
            <h1 className="text-3xl font-semibold tracking-[-0.02em]">{title}</h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
            )}
          </div>

          {children}
        </div>
      </div>

      {footer && (
        <div className="text-center text-sm text-muted-foreground lg:text-left">
          {footer}
        </div>
      )}
    </div>

    {/* gradient side */}
    <MeshGradient
      className="relative hidden lg:block lg:sticky lg:top-0 lg:h-svh lg:self-start"
      colors={['var(--primary)', 'var(--chart-1)', 'var(--chart-5)', 'var(--muted)']}
      points={5}
      softness={0.85}
      fallback="linear-gradient(140deg, oklch(0.95 0.07 160), oklch(0.97 0.04 190))"
    >
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 via-black/35 to-transparent p-12 pt-28">
        <p className="max-w-sm text-balance text-2xl font-semibold leading-snug tracking-[-0.02em] text-white">
          Book with a verified doctor, at a time that actually exists.
        </p>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
          You only ever see times your doctor is genuinely free.
        </p>
      </div>
    </MeshGradient>
  </div>
);

export default AuthShell;
