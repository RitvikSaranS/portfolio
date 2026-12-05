import { MediaLibrary } from '@/components/admin/media-library';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAllMedia } from '@/lib/admin/queries';

export const metadata = { title: 'Media' };

export default async function MediaPage() {
  const images = await getAllMedia('IMAGE');
  return (
    <>
      <AdminPageHeader
        title="Media"
        description="Images are resized to 2000px wide and stored privately; links stay the same forever."
      />
      <MediaLibrary images={images} />
    </>
  );
}
