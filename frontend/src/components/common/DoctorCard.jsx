import { Link } from 'react-router-dom';
import { BriefcaseMedical, GraduationCap, MapPin } from 'lucide-react';
import { BadgeCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import ClampedText from '@/components/common/ClampedText';


const Stat = ({ icon: Icon, value, label }) => (
  <div className="min-w-0 px-2 py-3 text-center">
    <Icon className="mx-auto mb-1.5 size-4 text-muted-foreground" aria-hidden="true" />
    <p className="truncate text-sm font-semibold">{value}</p>
    <p className="mt-0.5 truncate text-xs text-muted-foreground">{label}</p>
  </div>
);

const DoctorCard = ({ doctor }) => {
  const userId = doctor.user?._id;
  const name = doctor.user?.name ?? 'Doctor';

  return (
    <Card className="flex flex-col gap-0 overflow-hidden rounded-[14px] p-0">
      <div className="relative h-20 bg-gradient-to-br from-primary/40 via-accent to-primary/15">
        {doctor.specialization && (
          <Badge className="absolute right-3 top-3 bg-card text-card-foreground shadow-sm">
            {doctor.specialization}
          </Badge>
        )}

        {!doctor.isOnline && (
          <Badge variant="secondary" className="absolute left-3 top-3">
            Not booking
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col px-6 pb-6">
        <Avatar className="-mt-9 size-16 ring-4 ring-card">
          {doctor.photo && <AvatarImage src={doctor.photo} alt="" className="object-cover" />}
          <AvatarFallback className="bg-accent text-lg font-semibold text-accent-foreground">
            {name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <p className="mt-3 flex min-w-0 items-center gap-1.5 text-lg font-semibold">
          <span className="truncate">{name}</span>
          <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified doctor" />
        </p>

        {doctor.bio && (
          <ClampedText text={doctor.bio} className="mt-1 text-sm leading-relaxed text-muted-foreground" />
        )}

        <div className="mt-auto">
          <div className="mt-5 grid grid-cols-3 divide-x divide-border rounded-[10px] border border-border bg-muted/40">
            <Stat
              icon={BriefcaseMedical}
              value={
                typeof doctor.experienceYears === 'number' ? `${doctor.experienceYears}` : '--'
              }
              label={doctor.experienceYears === 1 ? 'year' : 'years'}
            />
            <Stat icon={GraduationCap} value={doctor.qualification || '--'} label="qualified" />
            <Stat icon={MapPin} value={doctor.city || '--'} label="city" />
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              {typeof doctor.consultationFee === 'number' ? (
                <>
                  {'₹'}
                  {doctor.consultationFee}
                  <span className="font-normal text-muted-foreground"> / visit</span>
                </>
              ) : (
                <span className="font-normal text-muted-foreground">Fee on request</span>
              )}
            </p>

            <Button
              nativeButton={false}
              className="h-9 rounded-lg px-4 text-sm"
              disabled={!doctor.isOnline}
              render={<Link to={doctor.isOnline ? `/patient/doctors/${userId}` : '#'} />}
            >
              Book consultation
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default DoctorCard;
