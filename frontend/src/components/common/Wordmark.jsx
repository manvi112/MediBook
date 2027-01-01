import { Link } from 'react-router-dom';

// The MediBook wordmark: "medibook" in lowercase, with a small plus in the
// theme's primary colour standing in for the dot on the i.
//
// How the plus is placed: the i is a dotless i (U+0131), wrapped in an
// inline-block span. The plus is an SVG positioned absolutely inside that span,
// centred over the stem. Every size is in em, so the plus scales with the text
// and the same markup works at any font size.
//
// The visible letters are hidden from screen readers (a dotless i would be read
// out oddly) and the link carries the name instead.
const SIZES = {
  sm: 'text-xl',
  default: 'text-2xl',
};

const Wordmark = ({ className = '', size = 'default' }) => (
  <Link
    to="/"
    aria-label="MediBook home"
    className={`inline-flex items-center ${className}`}
  >
    <span
      aria-hidden="true"
      className={`${SIZES[size] ?? SIZES.default} font-semibold leading-none tracking-[-0.02em]`}
    >
      med
      <span className="relative inline-block">
        {'\u0131'}
        <svg
          viewBox="0 0 12 12"
          className="absolute left-1/2 top-[-0.06em] size-[0.32em] -translate-x-1/2 text-primary"
          fill="currentColor"
        >
          <rect x="4.4" y="0" width="3.2" height="12" rx="1.6" />
          <rect x="0" y="4.4" width="12" height="3.2" rx="1.6" />
        </svg>
      </span>
      book
    </span>
  </Link>
);

export default Wordmark;
