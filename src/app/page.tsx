import { getCurrentUser } from '@/lib/auth';
import { listAccessibleDocuments, listUsers } from '@/lib/documents-service';
import { AuthScreen } from '@/components/AuthScreen';
import { DashboardClient } from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [currentUser, users] = await Promise.all([getCurrentUser(), listUsers()]);

  if (!currentUser) {
    return <AuthScreen users={users} />;
  }

  const documents = await listAccessibleDocuments(currentUser.id);

  return (
    <DashboardClient
      key={currentUser.id}
      currentUser={currentUser}
      users={users}
      initialDocuments={documents}
    />
  );
}
