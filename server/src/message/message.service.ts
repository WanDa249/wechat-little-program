import { Injectable, NotFoundException } from "@nestjs/common";
import { StoreService } from "../data/store.service";
import { MessageListQueryDto } from "./dto/message-list-query.dto";

@Injectable()
export class MessageService {
    constructor(private readonly storeService: StoreService) { }

    list(userId: string, query: MessageListQueryDto) {
        const state = this.storeService.getState();
        let records = state.messages.filter((item) => item.userId === userId);
        if (query.type) {
            records = records.filter((item) => item.type === query.type);
        }
        if (query.unreadOnly) {
            records = records.filter((item) => !item.read);
        }
        return records.sort((a, b) => b.time.localeCompare(a.time));
    }

    detail(userId: string, id: string) {
        const state = this.storeService.getState();
        const target = state.messages.find((item) => item.userId === userId && item.id === id);
        if (!target) {
            throw new NotFoundException("Message not found");
        }
        return target;
    }

    read(userId: string, id: string) {
        let found = false;
        this.storeService.mutate((draft) => {
            const target = draft.messages.find((item) => item.userId === userId && item.id === id);
            if (target) {
                target.read = true;
                found = true;
            }
        });
        if (!found) {
            throw new NotFoundException("Message not found");
        }
        return { id, read: true };
    }

    readAll(userId: string) {
        this.storeService.mutate((draft) => {
            draft.messages.forEach((item) => {
                if (item.userId === userId) {
                    item.read = true;
                }
            });
        });
        return { success: true };
    }

    remove(userId: string, id: string) {
        const before = this.storeService.getState().messages.length;
        this.storeService.mutate((draft) => {
            draft.messages = draft.messages.filter((item) => !(item.userId === userId && item.id === id));
        });
        const after = this.storeService.getState().messages.length;
        if (before === after) {
            throw new NotFoundException("Message not found");
        }
        return { id, removed: true };
    }
}
