import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { getCurrentUser } from '@/lib/auth';
import { getDocumentForUser, listUsers } from '@/lib/documents-service';
import { ServiceError } from '@/lib/types';
import { DocumentEditorClient } from '@/components/DocumentEditorClient';

export const dynamic = 'force-dynamic';

interface DocumentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  const [currentUser, users] = await Promise.all([getCurrentUser(), listUsers()]);
  if (!currentUser) {
    redirect('/');
  }

  const { id } = await params;

  try {
    const document = await getDocumentForUser(id, currentUser.id);
    return (
      <DocumentEditorClient
        key={`${document.id}-${currentUser.id}`}
        currentUser={currentUser}
        users={users}
        initialDocument={document}
      />
    );
  } catch (error) {
    const isForbidden = error instanceof ServiceError && error.status === 403;
    const message =
      error instanceof ServiceError ? error.message : 'Unable to load this document.';

    return (
      <div className="paper-grid flex min-h-screen flex-col items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="items-center pb-2">
            <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <ShieldAlert className="size-6" />
            </div>
            <Badge variant="outline" className="font-mono text-[10px]">
              {isForbidden ? 'HTTP 403' : 'HTTP 404'}
            </Badge>
            <h1 className="mt-2 font-display text-3xl text-foreground">
              {isForbidden ? 'Access Denied' : 'Document Not Found'}
            </h1>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <p className="text-sm text-muted-foreground">{message}</p>
            <p className="font-mono text-xs text-muted-foreground">
              Signed in as {currentUser.name} ({currentUser.email})
            </p>
          </CardContent>
          <CardFooter className="justify-center pt-2">
            <Button asChild>
              <Link href="/">
                <ArrowLeft className="size-4" />
                Back to Desk
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }
}
