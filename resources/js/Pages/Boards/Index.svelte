<script>
    import { inertia } from '@inertiajs/svelte';
    import { fade, fly } from 'svelte/transition';
    import Header from '../../Components/Header.svelte';
    import { router } from '@inertiajs/svelte';

    let { boards, workspace } = $props(); 

    let isCreating = $state(false);
    let isGenerating = $state(false); // New AI Modal State
    let isAiLoading = $state(false);
    
    let newBoardTitle = $state("");
    let newBoardBackground = $state("bg-gradient-to-r from-pink-500 to-rose-500");
    let aiPrompt = $state(""); // AI Input

    const gradients = [
        "bg-gradient-to-r from-pink-500 to-rose-500",
        "bg-gradient-to-r from-blue-500 to-cyan-500",
        "bg-gradient-to-r from-emerald-500 to-teal-500",
        "bg-gradient-to-r from-violet-500 to-purple-500",
        "bg-gradient-to-r from-amber-500 to-orange-500",
        "bg-gradient-to-r from-slate-700 to-slate-800"
    ];

    function createBoard() {
        if (!newBoardTitle) return;
        
        router.post('/boards', {
            title: newBoardTitle,
            workspaceId: workspace.id,
            background: newBoardBackground.replace("bg-gradient-", "") 
        }, {
            onSuccess: () => {
                isCreating = false;
                newBoardTitle = "";
            }
        });
    }

    function generateBoard() {
        if (!aiPrompt) return;
        isAiLoading = true;

        // Use axios or fetch directly for this API call to handle response easier
        // taking advantage of Inertia's router manual visit or fetch
        // BUT using router.post is fine if we return JSON, Inertia might try to render response.
        // Let's use fetch for API call then redirect manually.
        
        fetch('/api/ai/generate-board', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: aiPrompt,
                workspaceId: workspace.id
            })
        })
        .then(res => res.json())
        .then(data => {
            isAiLoading = false;
            if (data.success) {
                isGenerating = false;
                aiPrompt = "";
                // Use Inertia to visit the new board
                router.visit(`/boards/${data.boardId}`);
            } else {
                alert(data.error || "Failed to generate board");
            }
        })
        .catch(err => {
            isAiLoading = false;
            alert("Something went wrong");
            console.error(err);
        });
    }

    // Helper to get full bg class from stored string or select
    function getBgClass(bg) {
        if (bg.startsWith('bg-gradient-')) return bg;
        return `bg-gradient-${bg}`;
    }
</script>

<Header group="home" />

<div class="min-h-screen bg-slate-50 dark:bg-slate-950 pt-24 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto">
        <div class="flex items-center justify-between mb-8">
            <div>
                <h1 class="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <span class="bg-clip-text text-transparent bg-gradient-to-r from-brand-500 to-purple-500">
                        {workspace.name}
                    </span>
                </h1>
                <p class="mt-2 text-slate-500 dark:text-slate-400">Manage projects and tasks with your team.</p>
            </div>
            
            <button 
                onclick={() => isCreating = true}
                class="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium shadow-lg shadow-brand-500/30 transition-all flex items-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Create Board
            </button>
        </div>

        <!-- Boards Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {#each boards as board, i}
                <a href={`/boards/${board.id}`} use:inertia class="group relative aspect-video rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                    <div class={`absolute inset-0 ${getBgClass(board.background)} opacity-90 group-hover:opacity-100 transition-opacity`}></div>
                    <div class="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors"></div>
                    
                    <div class="absolute inset-0 p-5 flex flex-col justify-between">
                        <h3 class="text-xl font-bold text-white tracking-tight">{board.title}</h3>
                        <div class="flex justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0">
                             <div class="text-white/80 text-sm font-medium">View Board &rarr;</div>
                        </div>
                    </div>
                </a>
            {/each}

            <!-- Create Board Button (as a card) -->
            <button 
                onclick={() => isCreating = true}
                class="group relative aspect-video rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 flex flex-col items-center justify-center text-slate-500 hover:text-brand-500 transition-all bg-transparent hover:bg-brand-50 dark:hover:bg-slate-800"
            >
                <span class="text-lg font-medium">Create New Board</span>
            </button>
            
            <!-- Generate with AI Button -->
            <button 
                onclick={() => isGenerating = true}
                class="group relative aspect-video rounded-xl border-2 border-dashed border-purple-300 dark:border-purple-700 hover:border-purple-500 dark:hover:border-purple-500 flex flex-col items-center justify-center text-purple-500 hover:text-purple-600 transition-all bg-purple-50/50 dark:bg-purple-900/10 hover:bg-purple-100 dark:hover:bg-purple-900/20"
            >
                <div class="mb-2 p-3 bg-purple-100 dark:bg-purple-900/50 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8 text-purple-600 dark:text-purple-300">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                    </svg>
                </div>
                <span class="text-lg font-medium">Generate with AI</span>
                <span class="text-xs mt-1 text-purple-400">Describe it, we build it</span>
            </button>
        </div>
    </div>
</div>

<!-- AI Modal -->
{#if isGenerating}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" transition:fade onclick={() => !isAiLoading && (isGenerating = false)}>
        <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg p-8 relative overflow-hidden" in:fly={{y: 20}} onclick={(e) => e.stopPropagation()}>
            <!-- Background Decoration -->
            <div class="absolute -top-10 -right-10 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl"></div>
            <div class="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl"></div>

            <h2 class="text-2xl font-bold mb-2 text-slate-900 dark:text-white flex items-center gap-2 relative z-10">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6 text-purple-500">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                </svg>
                AI Board Generator
            </h2>
            <p class="text-slate-500 dark:text-slate-400 mb-6 relative z-10">Describe your project, and our AI will structure the board for you.</p>
            
            <div class="space-y-4 relative z-10">
                <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">What are you working on?</label>
                    <textarea 
                        bind:value={aiPrompt} 
                        placeholder="e.g. A wedding plan for 200 guests in Bali, including vendors, venue, and dress fitting..." 
                        class="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none resize-none h-32"
                        disabled={isAiLoading}
                    ></textarea>
                </div>
            </div>

            <div class="flex justify-end gap-3 mt-8 relative z-10">
                <button 
                    onclick={() => isGenerating = false} 
                    class="px-5 py-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors"
                    disabled={isAiLoading}
                >
                    Cancel
                </button>
                <button 
                    onclick={generateBoard} 
                    disabled={isAiLoading}
                    class="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-medium shadow-lg shadow-purple-500/30 flex items-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {#if isAiLoading}
                        <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Generating...
                    {:else}
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                        </svg>
                        Generate Magic
                    {/if}
                </button>
            </div>
        </div>
    </div>
{/if}

<!-- Create Board Modal -->
{#if isCreating}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" transition:fade onclick={() => isCreating = false}>
        <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6" in:fly={{y: 20}} onclick={(e) => e.stopPropagation()}>
            <h2 class="text-2xl font-bold mb-4 text-slate-900 dark:text-white">Create Board</h2>
            
            <div class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Board Title</label>
                    <input 
                        type="text" 
                        bind:value={newBoardTitle} 
                        placeholder="e.g. Project Alpha" 
                        class="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                </div>

                <div>
                    <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Background</label>
                    <div class="grid grid-cols-6 gap-2">
                        {#each gradients as bg}
                            <button 
                                class={`w-8 h-8 rounded-full ${bg} ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-800 ${newBoardBackground === bg ? 'ring-brand-500' : 'ring-transparent'}`}
                                onclick={() => newBoardBackground = bg}
                            ></button>
                        {/each}
                    </div>
                </div>
            </div>

            <div class="flex justify-end gap-3 mt-6">
                <button 
                    onclick={() => isCreating = false} 
                    class="px-4 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg font-medium"
                >
                    Cancel
                </button>
                <button 
                    onclick={createBoard} 
                    class="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-medium shadow-md"
                >
                    Create
                </button>
            </div>
        </div>
    </div>
{/if}
