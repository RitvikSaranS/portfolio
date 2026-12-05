import { ResumeManager } from '@/components/admin/resume-manager';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAllMedia } from '@/lib/admin/queries';

export const metadata = { title: 'Resume' };

export default async function SettingsPage() {
  const resumes = await getAllMedia('RESUME');
  return (
    <>
      <AdminPageHeader
        title="Resume"
        description="The newest upload is the one visitors get at /resume. The header shows a Resume button once one exists."
      />
      <ResumeManager resumes={resumes} />
    </>
  );
}
