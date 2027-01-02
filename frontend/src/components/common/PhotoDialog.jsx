import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const PhotoDialog = ({ src, alt, className = '', children }) => {
  const [open, setOpen] = useState(false);

  if (!src) return children;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View ${alt} full size`}
        className={`shrink-0 cursor-zoom-in rounded-full outline-none transition-opacity hover:opacity-85 focus-visible:ring-3 focus-visible:ring-ring/50 ${className}`}
      >
        {children}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="p-3 sm:max-w-md">
          <DialogTitle className="sr-only">{alt}</DialogTitle>
          <img src={src} alt={alt} className="max-h-[75svh] w-full rounded-lg object-contain" />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PhotoDialog;
