import { Link, useParams } from 'react-router';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Icon from '../components/Icon.jsx';
import { useApiData } from '../lib/hooks.js';
import ReportsPage from './ReportsPage.jsx';

export default function PatientReportsPage() {
  const path = `/patients/${encodeURIComponent(useParams().id)}`;
  const { data, error, reload } = useApiData(path);

  if (error) {
    return <div className="shell py-10"><ErrorNotice message={error} onRetry={reload} /></div>;
  }
  if (!data) return <p className="shell py-10">Loading…</p>;
  return (
    <ReportsPage
      basePath={`${path}/reports`}
      title={data.patient.name}
      backLink={
        <Link to="/patients" className="mb-6 inline-flex items-center gap-1 font-bold hover:underline">
          <Icon name="left" />All patients
        </Link>
      }
    />
  );
}
