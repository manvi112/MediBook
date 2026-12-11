import { Link } from 'react-router-dom';

const Wordmark = ({ className = '', size = 'default' }) => {
  const box = size === 'sm' ? 'size-8' : 'size-9';
  const icon = size === 'sm' ? 'size-4' : 'size-4.5';
  const text = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className={`flex ${box} items-center justify-center rounded-[11px] bg-[#0F6E56]`}>
        <svg viewBox="0 0 20 20" className={icon} fill="none" aria-hidden="true">
          <path
            d="M10 4.5v11M4.5 10h11"
            stroke="#ffffff"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className={`${text} font-semibold tracking-tight`}>MediBook</span>
    </Link>
  );
};

export default Wordmark;
