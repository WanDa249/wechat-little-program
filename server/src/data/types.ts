export type PublishStatus = "draft" | "pending" | "approved" | "rejected";

export interface UserRecord {
    id: string;
    openId?: string;
    account?: string;
    passwordHash?: string;
    name: string;
    avatar: string;
    role: "super_admin" | "reviewer" | "org_admin" | "user";
    points: number;
    level: number;
    bio?: string;
    tagline?: string;
    followers: number;
    following: number;
    followingOrganizationIds: string[];
}

export interface ProfileChangeRequestRecord {
    id: string;
    userId: string;
    oldName: string;
    newName: string;
    oldAvatar: string;
    newAvatar: string;
    oldBio: string;
    newBio: string;
    oldTagline: string;
    newTagline: string;
    status: "pending" | "approved" | "rejected";
    reason?: string;
    createdAt: string;
    reviewedAt?: string;
    reviewerId?: string;
}

export interface OrganizationRecord {
    id: string;
    name: string;
    avatar: string;
    description: string;
}

export interface ActivityRecord {
    id: string;
    title: string;
    cover: string;
    proposalFile?: string;
    category: string;
    location: string;
    latitude: number;
    longitude: number;
    date: string;
    time: string;
    participants: number;
    maxParticipants: number;
    organizerId: string;
    organizationId: string;
    tags: string[];
    description: string;
    estimatedDuration?: string;
    timeline?: Array<{ time: string; content: string }>;
    rules?: string[];
    status: "published" | "pending" | "rejected";
    createdAt: string;
}

export interface MessageRecord {
    id: string;
    userId: string;
    type: "system" | "registration" | "interaction" | "review";
    title: string;
    content: string;
    time: string;
    read: boolean;
    activityId?: string;
}

export interface PublishRecord {
    id: string;
    userId: string;
    activityId: string;
    status: PublishStatus;
    submitTime: string;
    feedback?: string;
}

export interface PublishDraftRecord {
    id: string;
    userId: string;
    kind: "activity" | "post";
    title: string;
    payloadJson: string;
    submitTime: string;
    updatedAt: string;
}

export interface ReviewTaskRecord {
    id: string;
    publishId: string;
    activityId: string;
    submitterId: string;
    submittedToOrganizationId: string;
    status: "pending" | "approved" | "rejected";
    remark?: string;
    createdAt: string;
    updatedAt: string;
}

export interface RegistrationRecord {
    id: string;
    activityId: string;
    userId: string;
    status: "pending" | "approved" | "cancelled";
    createdAt: string;
}

export interface FavoriteRecord {
    id: string;
    activityId: string;
    userId: string;
    createdAt: string;
}

export interface ReviewRecord {
    id: string;
    activityId: string;
    userId: string;
    rating: number;
    content: string;
    createdAt: string;
}

export interface RevokedTokenRecord {
    tokenHash: string;
    exp: number;
}

export interface AppStore {
    users: UserRecord[];
    organizations: OrganizationRecord[];
    activities: ActivityRecord[];
    messages: MessageRecord[];
    publishes: PublishRecord[];
    publishDrafts: PublishDraftRecord[];
    reviewTasks: ReviewTaskRecord[];
    registrations: RegistrationRecord[];
    favorites: FavoriteRecord[];
    reviews: ReviewRecord[];
    profileChangeRequests: ProfileChangeRequestRecord[];
    revokedRefreshTokens?: RevokedTokenRecord[];
}
