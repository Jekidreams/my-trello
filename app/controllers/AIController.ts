import { Response, Request } from "../../type";
import AIPlannerService from "../services/AIPlanner";

class AIController {
    
    /**
     * Generate a board based on prompt
     */
    public async generate(request: Request, response: Response) {
        const { prompt, workspaceId } = await request.json();

        if (!prompt) {
            return response.status(400).json({ error: "Prompt is required" });
        }

        try {
            // 1. Generate Plan
            const plan = await AIPlannerService.generateBoardPlan(prompt);

            // 2. Execute Plan (Save to DB)
            const boardId = await AIPlannerService.executePlan(
                request.user.id, 
                workspaceId, 
                plan
            );

            return response.json({ 
                success: true, 
                boardId, 
                message: "Board created successfully by AI" 
            });

        } catch (error) {
            console.error(error);
            return response.status(500).json({ 
                error: "Failed to generate board. Please try again." 
            });
        }
    }
}

export default new AIController();
