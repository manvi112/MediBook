import { MeshGradient } from '@/components/ui/mesh-gradient';
import Wordmark from '@/components/common/Wordmark';

const AuthShell = ({ title, subtitle, children, footer, wide = false }) => (
  <div className="min-h-svh bg-background lg:grid lg:grid-cols-[1fr_minmax(0,45%)]">
    {/* form side */}
    <div className="flex min-h-svh flex-col px-6 py-8 sm:px-10 lg:min-h-0">
      <Wordmark />

      <div className="flex flex-1 items-center justify-center py-10">
        <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-sm'}`}>
          <h1 className="text-3xl font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="mt-2 mb-7 text-sm leading-relaxed text-muted-foreground">
            {subtitle}
          </p>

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
      className="hidden flex-col justify-end gap-3 p-12 lg:flex"
      colors={['var(--primary)', '#34d399', '#5eead4', '#a7f3d0']}
      points={5}
      softness={0.85}
      fallback="linear-gradient(140deg, oklch(0.95 0.07 160), oklch(0.97 0.04 190))"
    >
      <p className="max-w-sm text-balance text-2xl font-semibold leading-snug tracking-[-0.02em]">
        Book with a verified doctor, at a time that actually exists.
      </p>
      <p className="max-w-sm text-sm leading-relaxed text-foreground/70">
        Availability is worked out live, so a slot disappears the moment someone
        else takes it.
      </p>
    </MeshGradient>
  </div>
);

export default AuthShell;
