import { ExternalLink, FileText } from 'lucide-react';
import * as doctorsApi from '@/api/doctors';
import { useToast } from '@/context/useToast';
import { openSignedLink } from '@/lib/openLink';

const CERTIFICATES = [
  ['degreeCertificate', 'Degree certificate'],
  ['registrationCertificate', 'Registration certificate'],
];

const MyCertificates = ({ profile }) => {
  const toast = useToast();
  const sent = CERTIFICATES.filter(([field]) => profile?.documents?.[field]);

  if (sent.length === 0) return null;

  const open = async (field) => {
    try {
      await openSignedLink(() => doctorsApi.getMyDocumentLink(field).then(data => data.url));
    } catch (err) {
      toast.error(err.message || 'Could not open the certificate');
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-3 text-sm font-medium">Certificates</h2>

      <ul className="grid gap-1">
        {sent.map(([field, label]) => (
          <li key={field}>
            <button
              type="button"
              onClick={() => open(field)}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <ExternalLink className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default MyCertificates;
