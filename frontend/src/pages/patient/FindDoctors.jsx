import { useState } from 'react';
import { Button } from '@/components/ui/button';
import DoctorCard from '@/components/common/DoctorCard';
import EmptyState from '@/components/common/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner';
import PageHeader from '@/components/common/PageHeader';
import Spinner from '@/components/common/Spinner';
import { inputClass } from '@/components/common/Field';
import * as doctorsApi from '@/api/doctors';
import { useApiData } from '@/hooks/useApiData';
import { useDebounced } from '@/hooks/useDebounced';

const EMPTY = { name: '', specialization: '', city: '' };


const FindDoctors = () => {
  const [form, setForm] = useState(EMPTY);


  const name = useDebounced(form.name);
  const specialization = useDebounced(form.specialization);
  const city = useDebounced(form.city);

  const { data, loading, error } = useApiData(
    () =>
      doctorsApi.list({
        limit: 50,
        ...(name && { name }),
        ...(specialization && { specialization }),
        ...(city && { city }),
      }),
    [name, specialization, city],
  );

  const doctors = data?.doctors ?? [];
  const isFiltered = Boolean(name || specialization || city);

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
        action={
          (form.name || form.specialization || form.city) && (
            <Button
              variant="ghost"
              className="h-9 rounded-lg px-3 text-sm"
              onClick={() => setForm(EMPTY)}
            >
              Clear
            </Button>
          )
        }
      />

      <div className="mb-8 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3">
        <input
          name="name"
          value={form.name}
          onChange={change}
          placeholder="Doctor name"
          aria-label="Doctor name"
          className={inputClass}
        />
        <input
          name="specialization"
          value={form.specialization}
          onChange={change}
          placeholder="Specialization"
          aria-label="Specialization"
          className={inputClass}
        />
        <input
          name="city"
          value={form.city}
          onChange={change}
          placeholder="City"
          aria-label="City"
          className={inputClass}
        />
      </div>

      {loading && (
        <div className="py-16">
          <Spinner label="Loading doctors" />
        </div>
      )}

      <ErrorBanner message={!loading ? error : ''} />

      {!loading && !error && doctors.length === 0 && (
        <EmptyState
          title={isFiltered ? 'No doctors matched' : 'No doctors yet'}
          body={
            isFiltered
              ? 'Try a different spelling, or search on just one field - partial words work.'
              : 'Doctors appear here once an admin has approved their registration.'
          }
          action={
            isFiltered && (
              <Button variant="outline" className="rounded-lg" onClick={() => setForm(EMPTY)}>
                Clear search
              </Button>
            )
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
