export interface Organization {
    id: string
    name: string
    avatar: string
    description: string
}

export interface ActivityReview {
    id: string
    userName: string
    userAvatar: string
    rating: number
    content: string
    time: string
}

export interface ActivityTimelineItem {
    time: string
    content: string
}

export interface Activity {
    id: string
    title: string
    cover: string
    category: string
    location: string
    latitude: number
    longitude: number
    date: string
    time: string
    participants: number
    maxParticipants: number
    organizer: {
        id: string
        name: string
        avatar: string
    }
    organization: Organization
    tags: string[]
    description: string
    estimatedDuration?: string
    timeline?: ActivityTimelineItem[]
    rules?: string[]
    isHot?: boolean
    isNew?: boolean
    distance?: number
    zone?: string
    reviews?: ActivityReview[]
    status?: "published" | "pending" | "approved" | "rejected" | "draft"
}

export interface Message {
    id: string
    type: "system" | "registration" | "interaction" | "review"
    title: string
    content: string
    time: string
    read: boolean
    activityId?: string
}

export interface PublishHistoryRecord {
    id: string
    activityId: string
    status: "draft" | "pending" | "approved" | "rejected"
    submitTime: string
    feedback?: string
}

export interface RegistrationRecord {
    id: string
    activityId: string
    userId: string
    status: "pending" | "approved" | "cancelled"
    createdAt: string
    activity: Activity
}

export interface ReviewTask {
    id: string
    publishId: string
    activityId: string
    submitterId: string
    submittedToOrganizationId: string
    status: "pending" | "approved" | "rejected"
    remark?: string
    createdAt: string
    updatedAt: string
    activity?: Activity
    submitter?: {
        id: string
        name: string
        avatar: string
    }
    submittedToOrganizationName?: string
}
