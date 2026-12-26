import { MilestoneManager } from '@/components/admin/milestone-manager';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAdminMilestones } from '@/lib/admin/queries';

export const metadata = { title: 'Milestones' };

export default async function MilestonesPage() {
  const milestones = await getAdminMilestones();
  return (
    <>
      <AdminPageHeader
        title="Milestones"
        description="Dated moments (promotions, awards, talks, launches) shown on /journey alongside your projects and posts."
      />
      <MilestoneManager milestones={milestones} />
    </>
  );
}
