export type ShareRole = 'editor' | 'viewer';
export type AccessRole = 'owner' | ShareRole;

export interface User {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  avatarColor: string;
}

export interface DocumentShare {
  id: string;
  documentId: string;
  userId: string;
  userName: string;
  userEmail: string;
  avatarColor: string;
  role: ShareRole;
  createdAt: string;
}

export interface DocumentSummary {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerAvatarColor: string;
  accessRole: AccessRole;
  shareCount: number;
  sourceFilename: string | null;
  previewText: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetail extends DocumentSummary {
  content: string;
  shares: DocumentShare[];
}

export class ServiceError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ServiceError';
    this.status = status;
  }
}
