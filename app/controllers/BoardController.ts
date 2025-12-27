import { Response, Request } from "../../type";
import KanbanService from "../services/KanbanService";
import DB from "../services/DB";

class BoardController {
    
    /**
     * Display a listing of the boards.
     */
    public async index(request: Request, response: Response) {
        // Auto-create workspace for MVP
        let workspace = await DB.from("workspaces").where("user_id", request.user.id).first();
        if (!workspace) {
            const [id] = await DB("workspaces").insert({
                user_id: request.user.id,
                name: "My Workspace",
                description: "Default Workspace",
            });
            workspace = await DB.from("workspaces").where("id", id).first();
        }

        const boards = await KanbanService.getBoards(workspace.id);
        
        return response.inertia("Boards/Index", { boards, workspace });
    }

    /**
     * Display the specified board.
     */
    public async show(request: Request, response: Response) {
        const boardId = parseInt(request.params.id);
        const board = await KanbanService.getBoardDetail(boardId);
        
        if (!board) return response.status(404).send("Board not found");
        
        return response.inertia("Boards/Show", { board });
    }

    /**
     * Store a newly created board in storage.
     */
    public async store(request: Request, response: Response) {
        const { title, workspaceId, background } = await request.json();
        
        const boardId = await KanbanService.createBoard({
            userId: request.user.id,
            workspaceId,
            title,
            background
        });

        return response.redirect(`/boards/${boardId}`);
    }

    /**
     * Store a newly created list in storage.
     */
    public async storeList(request: Request, response: Response) {
        const boardId = parseInt(request.params.id);
        const { title } = await request.json();
        
        await KanbanService.createList({
            boardId,
            title
        });

        return response.redirect(request.headers.referer || `/boards/${boardId}`);
    }

    /**
     * Store a newly created card in storage.
     */
    public async storeCard(request: Request, response: Response) {
        const listId = parseInt(request.params.id);
        const { title } = await request.json();
        
        await KanbanService.createCard({
            listId,
            title
        });
        
        return response.redirect(request.headers.referer || '/boards');
    }

    /**
     * Move a card to a different position or list.
     */
    public async moveCard(request: Request, response: Response) {
        const { cardId, targetListId, newPosition } = await request.json();
        
        try {
            await KanbanService.moveCard({
                cardId,
                targetListId,
                newPosition
            });
            return response.redirect(request.headers.referer || 'back');
        } catch (error) {
            console.error(error);
            return response.status(500).json({ error: "Failed to move card" });
        }
    }

    /**
     * Update card details (title, content, checklist, etc)
     */
    public async updateCard(request: Request, response: Response) {
        const cardId = parseInt(request.params.id);
        const data = await request.json();

        try {
            await KanbanService.updateCard(cardId, data);
            
            // Return JSON for modal updates to avoid full page reload flicker if preferred,
            // OR use redirect 'back' if we want simple Inertia prop refresh.
            // Since we are in a modal and might want to keep it open or just update local state,
            // Inertia 'back' is safest to sync 'board' prop.
            return response.redirect(request.headers.referer || 'back');
        } catch (error) {
            console.error(error);
            return response.status(500).json({ error: "Failed to update card" });
        }
    }

    /**
     * Delete/Archive Card
     */
    public async deleteCard(request: Request, response: Response) {
        const cardId = parseInt(request.params.id);

        try {
            await KanbanService.deleteCard(cardId);
            return response.redirect(request.headers.referer || 'back');
        } catch (error) {
             console.error(error);
             return response.status(500).json({ error: "Failed to delete card" });
        }
    }

    /**
     * Copy Card
     */
    public async copyCard(request: Request, response: Response) {
        const cardId = parseInt(request.params.id);

        try {
            await KanbanService.copyCard(cardId);
            return response.redirect(request.headers.referer || 'back');
        } catch (error) {
            console.error(error);
            return response.status(500).json({ error: "Failed to copy card" });
        }
    }

    /**
     * Move a list to a different position.
     */
    public async moveList(request: Request, response: Response) {
        const { listId, newPosition } = await request.json();
        
        try {
            await KanbanService.moveList(listId, newPosition);
            return response.redirect(request.headers.referer || 'back');
        } catch (error) {
            console.error(error);
            return response.status(500).json({ error: "Failed to move list" });
        }
    }
}

export default new BoardController();
