import DB from "./DB";

export interface CreateBoardDTO {
    userId: number;
    workspaceId: number;
    title: string;
    description?: string;
    background?: string;
}

export interface CreateListDTO {
    boardId: number;
    title: string;
}

export interface CreateCardDTO {
    listId: number;
    title: string;
    content?: string;
    priority?: string;
    deadline?: Date;
}

export interface MoveCardDTO {
    cardId: number;
    targetListId: number;
    newPosition: number;
}

class KanbanService {
    /**
     * Get all boards for a specific workspace
     */
    public async getBoards(workspaceId: number) {
        return await DB.from("boards")
            .where("workspace_id", workspaceId)
            .whereNot("status", "archived")
            .orderBy("position", "asc");
    }

    /**
     * Create a new board
     */
    public async createBoard(data: CreateBoardDTO) {
        // Get max position
        const maxPos = await DB.from("boards")
            .where("workspace_id", data.workspaceId)
            .max("position as max")
            .first();
        
        const position = (maxPos?.max || 0) + 1;

        const [id] = await DB("boards").insert({
            workspace_id: data.workspaceId,
            title: data.title,
            description: data.description,
            background: data.background || 'default',
            position,
            status: 'active'
        }); // SQLite returns [id]

        // Create default lists? Optional, but Trello usually does (To Do, Doing, Done)
        await this.createDefaultLists(id);

        return id;
    }

    private async createDefaultLists(boardId: number) {
        const defaults = ["To Do", "Doing", "Done"];
        for (let i = 0; i < defaults.length; i++) {
            await DB("lists").insert({
                board_id: boardId,
                title: defaults[i],
                position: i
            });
        }
    }

    /**
     * Get Full Board Detail (Board -> Lists -> Cards)
     */
    public async getBoardDetail(boardId: number) {
        // 1. Get Board Info
        const board = await DB.from("boards").where("id", boardId).first();
        if (!board) return null;

        // 2. Get Lists
        const lists = await DB.from("lists")
            .where("board_id", boardId)
            .where("is_archived", false)
            .orderBy("position", "asc");

        // 3. Get Cards for all these lists
        const listIds = lists.map((l: any) => l.id);
        const cards = await DB.from("cards")
            .whereIn("list_id", listIds)
            .where("is_archived", false)
            .orderBy("position", "asc");

        // 4. Merge Cards into Lists
        const listsWithCards = lists.map((list: any) => {
            return {
                ...list,
                cards: cards.filter((c: any) => c.list_id === list.id)
            };
        });

        return {
            ...board,
            lists: listsWithCards
        };
    }

    /**
     * Create a new List
     */
    public async createList(data: CreateListDTO) {
        const maxPos = await DB.from("lists")
            .where("board_id", data.boardId)
            .max("position as max")
            .first();
            
        const position = (maxPos?.max || 0) + 1;

        const [id] = await DB("lists").insert({
            board_id: data.boardId,
            title: data.title,
            position,
        });

        return await DB.from("lists").where("id", id).first();
    }

    /**
     * Create a new Card
     */
    public async createCard(data: CreateCardDTO) {
        const maxPos = await DB.from("cards")
            .where("list_id", data.listId)
            .max("position as max")
            .first();

        const position = (maxPos?.max || 0) + 1;

        const [id] = await DB("cards").insert({
            list_id: data.listId,
            title: data.title,
            content: data.content,
            priority: data.priority || 'medium',
            deadline: data.deadline,
            position
        });

        return await DB.from("cards").where("id", id).first();
    }

    /**
     * Move Card (Drag & Drop Logic)
     * Handles reordering within the same list AND moving across lists.
     */
    public async moveCard(data: MoveCardDTO) {
        const { cardId, targetListId, newPosition } = data;
        
        // 1. Get current card info
        const card = await DB.from("cards").where("id", cardId).first();
        if (!card) throw new Error("Card not found");

        const oldListId = card.list_id;
        const oldPosition = card.position;

        // Transaction for safety
        await DB.transaction(async (trx) => {
            // If moving to a different list
            if (oldListId !== targetListId) {
                // A. Shift items in OLD list (close the gap)
                await trx("cards")
                    .where("list_id", oldListId)
                    .where("position", ">", oldPosition)
                    .decrement("position", 1);

                // B. Shift items in NEW list (make space)
                await trx("cards")
                    .where("list_id", targetListId)
                    .where("position", ">=", newPosition)
                    .increment("position", 1);

                // C. Update the card
                await trx("cards")
                    .where("id", cardId)
                    .update({
                        list_id: targetListId,
                        position: newPosition,
                        updated_at: new Date()
                    });
            } else {
                // Moving within SAME list
                if (oldPosition === newPosition) return; // No change

                if (oldPosition < newPosition) {
                    // Moving DOWN: Shift items between old and new UP (decrement)
                    await trx("cards")
                        .where("list_id", oldListId)
                        .whereBetween("position", [oldPosition + 1, newPosition])
                        .decrement("position", 1);
                } else {
                    // Moving UP: Shift items between new and old DOWN (increment)
                    await trx("cards")
                        .where("list_id", oldListId)
                        .whereBetween("position", [newPosition, oldPosition - 1])
                        .increment("position", 1);
                }

                 // Update the card
                 await trx("cards")
                 .where("id", cardId)
                 .update({
                     position: newPosition,
                     updated_at: new Date()
                 });
            }
        });
        
        return true;
    }

    /**
     * Update Card Details
     */
    public async updateCard(cardId: number, data: Partial<CreateCardDTO> & { checklist?: any[] }) {
        await DB("cards")
            .where("id", cardId)
            .update({
                title: data.title,
                content: data.content,
                priority: data.priority,
                deadline: data.deadline,
                checklist: data.checklist ? JSON.stringify(data.checklist) : undefined,
                updated_at: new Date()
            });
            
        return await DB.from("cards").where("id", cardId).first();
    }

    /**
     * Archive/Delete Card
     */
    public async deleteCard(cardId: number) {
        // Soft delete: is_archived = true
        return await DB("cards")
            .where("id", cardId)
            .update({
                is_archived: true,
                updated_at: new Date()
            });
    }

    /**
     * Copy Card
     */
    /**
     * Copy Card
     */
    public async copyCard(cardId: number) {
        // 1. Get original card
        const original = await DB("cards").where("id", cardId).first();
        if (!original) throw new Error("Card not found");

        // 2. Get max position in same list
        const maxPos = await DB.from("cards")
            .where("list_id", original.list_id)
            .max("position as max")
            .first();
        const position = (maxPos?.max || 0) + 1;

        // 3. Insert new card
        const [id] = await DB("cards").insert({
            list_id: original.list_id,
            title: `${original.title} (Copy)`,
            content: original.content,
            priority: original.priority,
            deadline: original.deadline,
            checklist: original.checklist,
            position
        });

        return await DB.from("cards").where("id", id).first();
    }

    /**
     * Move List (Drag & Drop Logic)
     */
    public async moveList(listId: number, newPosition: number) {
        // 1. Get current list info
        const list = await DB.from("lists").where("id", listId).first();
        if (!list) throw new Error("List not found");

        const boardId = list.board_id;
        const oldPosition = list.position;

        if (oldPosition === newPosition) return; // No change

        // Transaction for safety
        await DB.transaction(async (trx) => {
            if (oldPosition < newPosition) {
                // Moving RIGHT: Shift items between old and new LEFT (decrement)
                await trx("lists")
                    .where("board_id", boardId)
                    .whereBetween("position", [oldPosition + 1, newPosition])
                    .decrement("position", 1);
            } else {
                // Moving LEFT: Shift items between new and old RIGHT (increment)
                await trx("lists")
                    .where("board_id", boardId)
                    .whereBetween("position", [newPosition, oldPosition - 1])
                    .increment("position", 1);
            }

            // Update the list
            await trx("lists")
                .where("id", listId)
                .update({
                    position: newPosition,
                    updated_at: new Date()
                });
        });

        return true;
    }
}

export default new KanbanService();
