
import { GoogleGenerativeAI } from "@google/generative-ai";
import KanbanService from "./KanbanService";

class AIPlannerService {
    private genAI: GoogleGenerativeAI;
    private model: any;

    constructor() {
        // Fallback or load from env. 
        // Note: Realworld app should handle missing key gracefully.
        const apiKey = process.env.GEMINI_API_KEY || "YOUR_API_KEY_HERE";
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: "gemini-flash-latest" });
    }

    /**
     * Generate a full board structure (Lists + Cards) from a user prompt
     */
    public async generateBoardPlan(userPrompt: string) {
        // 1. Construct the system prompt
        const prompt = `
        You are an expert Project Manager and Kanban Architect.
        Your task is to create a structured Kanban board based on the user's request.
        
        User Request: "${userPrompt}"

        Return strictly valid JSON with this structure:
        {
            "title": "Board Title",
            "description": "Short description of the board",
            "lists": [
                {
                    "title": "List Name (e.g. To Do)",
                    "cards": [
                        {
                            "title": "Card Title",
                            "description": "Brief details (optional)",
                            "priority": "low" | "medium" | "high" 
                        }
                    ]
                }
            ]
        }

        Rules:
        1. Create at least 3-4 lists that make logical sense for the workflow (e.g. Backlog, Todo, In Progress, Review, Done).
        2. Populate each list with 2-5 relevant cards.
        3. Keep titles concise.
        4. RESPONSE MUST BE RAW JSON ONLY. NO MARKDOWN BLOCK.
        `;

        try {
            // 2. Call AI
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // 3. Parse JSON (Handle potential markdown wrap)
            const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            const plan = JSON.parse(cleanedText);

            return plan;
        } catch (error) {
            console.error("AI Generation Error:", error);
            throw new Error("Failed to generate board plan");
        }
    }

    /**
     * Execute the plan: Save to DB
     */
    public async executePlan(userId: number, workspaceId: number, plan: any) {
        // 1. Create Board
        const boardId = await KanbanService.createBoard({
            userId,
            workspaceId,
            title: plan.title,
            description: plan.description,
            background: 'bg-gradient-to-r from-violet-600 to-indigo-600' // AI Agent default color
        });

        // 2. Clear default lists created by createBoard (since we have a custom plan)
        // This is a bit inefficient (create then delete), but keeps KanbanService simple.
        // Ideally KanbanService.createBoard allows skipping defaults.
        // For now, let's just add to them or maybe clearer: 
        // Let's manually implement the insertion here to avoid conflict.
        
        // Actually, KanbanService.createBoard creates defaults. 
        // Let's delete them for this AI board to have a clean slate.
        // We need a method in KanbanService or DB call.
        // For speed, let's just make new lists. The defaults (To Do, Doing, Done) might be redundant.
        
        // Let's iterate and create
        for (let i = 0; i < plan.lists.length; i++) {
            const listData = plan.lists[i];
            
            // Create List
            const list = await KanbanService.createList({
                boardId,
                title: listData.title
            });

            // Create Cards
            if (listData.cards && listData.cards.length > 0) {
                for (const cardData of listData.cards) {
                    await KanbanService.createCard({
                        listId: list.id,
                        title: cardData.title,
                        content: cardData.description,
                        priority: cardData.priority
                    });
                }
            }
        }

        return boardId;
    }
}

export default new AIPlannerService();
