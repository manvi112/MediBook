import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import DoctorCard from '@/components/common/DoctorCard';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import { CardGridSkeleton } from '@/components/common/ListSkeletons';
import { doctorListQuery } from '@/lib/queries';
import { useDebounced } from '@/hooks/useDebounced';

const EMPTY = { name: '', specialization: '', city: '' };

const FindDoctors = () => {
  const [form, setForm] = useState(EMPTY);

  const name = useDebounced(form.name);
  const specialization = useDebounced(form.specialization);
  const city = useDebounced(form.city);

  const filters = { name, specialization, city };

  const { data, isLoading: loading, error } = useQuery({
    ...doctorListQuery(filters),
    placeholderData: previous => previous,
  });

  const doctors = data?.doctors ?? [];
  const isFiltered = Boolean(name || specialization || city);
  const hasInput = Boolean(form.name || form.specialization || form.city);

  const change = (event) =>
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <div>
      <PageHeader
        title="Find doctors"
        className="mb-6"
        subtitle={
          loading
            ? 'Searching...'
            : `${doctors.length} doctor${doctors.length === 1 ? '' : 's'} ${
                isFiltered ? 'matched' : 'available'
              }`
        }
      />

      <Card className="mb-8 flex-row flex-wrap items-end gap-4 rounded-[14px] p-4">
        <label className="w-full sm:w-44">
          <span className="mb-1.5 block text-sm font-semibold">Specialization</span>
          <Input
            name="specialization"
            value={form.specialization}
            onChange={change}
            placeholder="Cardiology"
            className="h-10 rounded-[8px]"
          />
        </label>

        <label className="w-full sm:w-44">
          <span className="mb-1.5 block text-sm font-semibold">City</span>
          <Input
            name="city"
            value={form.city}
            onChange={change}
            placeholder="Ahmedabad"
            className="h-10 rounded-[8px]"
          />
        </label>

        <label className="relative w-full sm:w-60">
          <span className="mb-1.5 block text-sm font-semibold">Doctor name</span>
          <Search
            className="pointer-events-none absolute bottom-3 left-3 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            name="name"
            value={form.name}
            onChange={change}
            placeholder="Search here..."
            className="h-10 rounded-[8px] pl-9"
          />
        </label>

        {/* only offered once there is something to clear */}
        {hasInput && (
          <Button
            variant="ghost"
            className="h-10 rounded-[8px] px-4 text-sm sm:ml-auto"
            onClick={() => setForm(EMPTY)}
          >
            Clear
          </Button>
        )}
      </Card>

      {loading && <CardGridSkeleton count={6} columns="sm:grid-cols-2 xl:grid-cols-3" />}

      <ErrorBanner message={!loading ? error?.message : ''} />

      {!loading && !error && doctors.length === 0 && (
        <EmptyState
          title={isFiltered ? 'No doctors matched' : 'No doctors yet'}
          body={
            isFiltered
              ? 'No doctor matches all of these filters.'
              : 'Doctors appear here once an admin has approved their registration.'
          }
        />
      )}

      {!loading && !error && doctors.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {doctors.map(doctor => (
            <DoctorCard key={doctor._id} doctor={doctor} />
          ))}
        </div>
      )}
    </div>
  );
};

export default FindDoctors;
