import { Smile } from 'lucide-react';
import { usePatientId, useT } from '../../lib/session';
import { PageHeader } from '../../components/ui';
import { DentalChart } from '../../components/teeth/DentalChart';

export function History() {
  const pid = usePatientId();
  const { t } = useT();
  return (
    <div>
      <PageHeader title={t('chartTitle')} sub={t('chartSub')} icon={<Smile size={22} />} />
      <DentalChart key={pid} patientId={pid} />
    </div>
  );
}
