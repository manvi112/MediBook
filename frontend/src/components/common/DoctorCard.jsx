import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';


const DoctorCard = ({ doctor }) => {
  const userId = doctor.user?._id;

  const credentials = [
    doctor.qualification,
    typeof doctor.experienceYears === 'number' && `${doctor.experienceYears} yrs exp`,
  ].filter(Boolean);

  return (
    <article className="flex flex-col rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{doctor.user?.name ?? 'Doctor'}</p>
          <p className="truncate text-sm text-primary">{doctor.specialization}</p>
        </div>

        {!doctor.isOnline && (
          <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
            Not booking
          </span>
        )}
      </div>

      {credentials.length > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">{credentials.join(' · ')}</p>
      )}

      {(doctor.clinicAddress || doctor.city) && (
        <p className="mt-1 text-sm text-muted-foreground">
          {doctor.clinicAddress || doctor.city}
        </p>
      )}

      {doctor.bio && (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {doctor.bio}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p className="text-sm font-medium">
          {typeof doctor.consultationFee === 'number' ? (
            <>
              {'₹'}
              {doctor.consultationFee}
              <span className="font-normal text-muted-foreground"> / visit</span>
            </>
          ) : (
            <span className="text-muted-foreground">Fee on request</span>
          )}
        </p>

        <Button
          nativeButton={false}
          className="h-9 rounded-lg px-4 text-sm"
          disabled={!doctor.isOnline}
          render={<Link to={doctor.isOnline ? `/patient/doctors/${userId}` : '#'} />}
        >
          Book
        </Button>
      </div>
    </article>
  );
};

export default DoctorCard;
