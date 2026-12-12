import { Link } from 'react-router-dom';
import { MeshGradient } from '@/components/ui/mesh-gradient';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/useAuth';
import Wordmark from '@/components/common/Wordmark';
import { homeFor } from '@/utils/routes';


const Pill = ({ children }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3.5 py-1.5 text-xs font-medium backdrop-blur">
    <span className="size-1.5 rounded-full bg-primary" />
    {children}
  </span>
);

const STEPS = [
  {
    title: 'Describe what is wrong',
    body: 'Tell the assistant your symptoms and it points you to the right specialisation, so you are not guessing which doctor to see.',
  },
  {
    title: 'Pick a time that actually exists',
    body: 'Availability is worked out live from each doctor’s schedule, so a slot disappears the moment someone else takes it.',
  },
  {
    title: 'Get it confirmed',
    body: 'Your doctor confirms from their dashboard and you get an email, with everything kept in one place.',
  },
];

const LandingPage = () => {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="absolute inset-x-0 top-0 z-20">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Wordmark />

          <div className="flex items-center gap-2">
            {!loading && user ? (
              <Button
                className="h-10 rounded-xl px-5"
                nativeButton={false}
                render={<Link to={homeFor(user.role)} />}
              >
                Go to dashboard
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  className="h-10 rounded-xl px-4"
                  nativeButton={false}
                  render={<Link to="/login" />}
                >
                  Log in
                </Button>
                <Button
                  className="h-10 rounded-xl px-5"
                  nativeButton={false}
                  render={<Link to="/signup" />}
                >
                  Get started
                </Button>
              </>
            )}
          </div>
        </nav>
      </header>


      <MeshGradient
        className="relative flex min-h-svh flex-col items-center justify-center gap-7 px-6 text-center"
        colors={['var(--primary)', '#34d399', '#5eead4', '#a7f3d0']}
        points={5}
        softness={0.85}
        fade="bottom"
        fallback="linear-gradient(140deg, oklch(0.95 0.07 160), oklch(0.97 0.04 190))"
      >
        <Pill>AI-powered specialist matching</Pill>

        <h1 className="max-w-3xl text-balance text-5xl font-semibold leading-[1.06] tracking-[-0.02em] sm:text-6xl md:text-7xl">
          Healthcare that fits around <em className="italic">your</em> life
        </h1>

        <p className="max-w-xl text-balance text-base leading-relaxed text-foreground/75 sm:text-lg">
          Find the right specialist, see when they are genuinely free, and book in
          a few seconds. No phone calls, no waiting to hear back.
        </p>

        <div className="mt-1 flex flex-col gap-3 sm:flex-row">
          <Button
            className="h-12 rounded-xl px-7 text-base"
            nativeButton={false}
            render={<Link to="/signup" />}
          >
            Book an appointment
          </Button>
          <Button
            variant="outline"
            className="h-12 rounded-xl bg-background/60 px-7 text-base backdrop-blur"
            nativeButton={false}
            render={<Link to="/signup/doctor" />}
          >
            I&rsquo;m a doctor
          </Button>
        </div>

        <p className="text-xs text-foreground/60">
          Free to use. Every doctor is verified before their profile goes live.
        </p>
      </MeshGradient>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          How it works
        </p>
        <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-[-0.02em] sm:text-4xl">
          Three steps, and none of them are a phone call
        </h2>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="rounded-2xl border border-border bg-card p-7 shadow-xs"
            >
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                {index + 1}
              </span>
              <h3 className="mt-5 text-lg font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* For doctors */}
      <section className="mx-auto max-w-6xl px-6 pb-24 md:pb-32">
        <div className="overflow-hidden rounded-3xl border border-border bg-muted/40">
          <div className="grid items-center gap-10 p-10 md:grid-cols-2 md:p-14">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                For doctors
              </p>
              <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight tracking-[-0.02em] sm:text-4xl">
                Your calendar, not your phone
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
                Set the hours you actually work, including split shifts and
                different appointment lengths across the day. Patients only ever
                see slots you are free for, and you confirm or cancel from one
                screen.
              </p>

              <Button
                className="mt-7 h-11 rounded-xl px-6"
                nativeButton={false}
                render={<Link to="/signup/doctor" />}
              >
                Register as a doctor
              </Button>
            </div>

            <ul className="grid gap-3 text-sm">
              {[
                'Morning and evening clinics on the same day',
                'Different slot lengths per shift',
                'Two patients can never take the same slot',
                'Verified with your degree and registration certificates',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 rounded-xl border border-border bg-background p-4"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary">
                    <svg viewBox="0 0 20 20" className="size-3" fill="none" aria-hidden="true">
                      <path
                        d="M5 10.5l3.2 3.2L15 7"
                        stroke="currentColor"
                        className="text-primary-foreground"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <Wordmark />
          <p className="text-xs text-muted-foreground">&copy; 2026 MediBook</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
