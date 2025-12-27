<script>
    import { inertia } from '@inertiajs/svelte';
    import Header from '../../Components/Header.svelte';
    import { router } from '@inertiajs/svelte';
    import { fade } from 'svelte/transition';
    import { dndzone } from 'svelte-dnd-action';
    import { flip } from 'svelte/animate';

    let { board } = $props();
    
    // Create a local reactive copy of lists for optimistic UI updates
    let localLists = $state(board.lists);

    // Sync local state when props change (e.g. after server reload)
    $effect(() => {
        localLists = board.lists;
    });
    
    let isAddingList = $state(false);
    let newListTitle = $state("");

    // State for helping "Add Card" UI per list
    let addingCardToList = $state(null); // stores listId
    let newCardTitle = $state("");

    // Drag and Drop State
    const flipDurationMs = 200;
    
    function handleDndConsider(listId, e) {
        const listIndex = localLists.findIndex(l => l.id === listId);
        localLists[listIndex].cards = e.detail.items;
    }

    function handleDndFinalize(listId, e) {
        const listIndex = localLists.findIndex(l => l.id === listId);
        const newCards = e.detail.items;
        
        localLists[listIndex].cards = newCards;

        // We need to persist changes to server.
        const { id: cardId } = e.detail.info;
        
        // Find the card in the new list to get its new index
        const newPosition = newCards.findIndex(c => c.id === cardId);
        
        // Only trigger move if the card is PRESENT in this list (meaning this is the destination list)
        // If newPosition is -1, it means this was the source list and the card was removed.
        if (cardId && newPosition !== -1) {
             router.post('/cards/move', {
                cardId,
                targetListId: listId,
                newPosition: newPosition
             }, {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                     // Sync server state silently
                }
             });
        }
    }

    function addList() {
        if (!newListTitle) return;
        router.post(`/boards/${board.id}/lists`, {
            title: newListTitle
        }, {
             onSuccess: () => {
                isAddingList = false;
                newListTitle = "";
             }
        });
    }

    function addCard(listId) {
        if (!newCardTitle) return;
        router.post(`/lists/${listId}/cards`, { title: newCardTitle }, {
             preserveScroll: true,
             onSuccess: () => {
                // Keep the input open for multiple entry
                // addingCardToList = null; 
                newCardTitle = "";
             }
        });
    }

    // Helper for BG
    function getBgClass(bg) {
        if (!bg) return 'bg-slate-100 dark:bg-slate-900';
        if (bg.startsWith('bg-gradient-')) return bg;
        if (bg === 'default') return 'bg-gradient-to-r from-pink-500 to-rose-500';
        return `bg-gradient-${bg}`;
    }

    // Card Detail Modal Logic
    import CardDetailModal from '../../Components/CardDetailModal.svelte';
    let addingCardDetail = $state(null);

    function openCardDetail(card) {
        addingCardDetail = card;
    }


    function handleListDndConsider(e) {
        localLists = e.detail.items;
    }

    function handleListDndFinalize(e) {
        localLists = e.detail.items;
        const { id: listId } = e.detail.info;
        const newPosition = localLists.findIndex(l => l.id === listId);

        if (listId && newPosition !== -1) {
            router.post('/lists/move', {
                listId,
                newPosition
            }, {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    // Sync success
                }
            });
        }
    }
</script>

<div class={`h-screen flex flex-col overflow-hidden ${getBgClass(board.background)} pt-[85px]`}>
    <!-- Navbar with some transparency override if needed -->
    <Header group="board" />
    
    <!-- Subheader / Board Status Bar -->
    <div class="bg-black/20 backdrop-blur-sm text-white px-6 py-3 flex items-center justify-between z-10">
        <h1 class="text-xl font-bold drop-shadow-md">{board.title}</h1>
        <div class="flex items-center gap-2">
            <!-- Avatars or Filter buttons here -->
            <button class="bg-white/20 hover:bg-white/30 px-3 py-1 rounded text-sm font-medium transition-colors">
                Share
            </button>
        </div>
    </div>

    <!-- Main Canvas -->
    <main class="flex-1 overflow-x-auto overflow-y-hidden w-full relative">
        <div class="absolute inset-0 px-4 pb-4 pt-4 inline-flex items-start gap-4">
            
            <!-- Lists Container (Draggable) -->
            <div 
                class="flex gap-4 h-full" 
                use:dndzone={{items: localLists, flipDurationMs, type: 'list', direction: 'horizontal'}} 
                onconsider={handleListDndConsider} 
                onfinalize={handleListDndFinalize}
            >
                {#each localLists as list (list.id)}
                    <div 
                        class="w-72 flex-shrink-0 flex flex-col max-h-full bg-gray-100 dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700"
                        animate:flip={{duration: flipDurationMs}}
                    >
                        <!-- List Header -->
                        <div class="p-3 flex justify-between items-center cursor-grab active:cursor-grabbing handle">
                            <h3 class="font-bold text-slate-700 dark:text-slate-200 px-2 text-sm">{list.title}</h3>
                            <button class="p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 rounded">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM12.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM18.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" /></svg>
                            </button>
                        </div>

                        <!-- Cards Container (Droppable Zone) -->
                        <div 
                            class="flex-1 overflow-y-auto px-2 space-y-2 min-h-[4rem] custom-scrollbar"
                            use:dndzone={{items: list.cards, flipDurationMs, type: 'card', dropTargetStyle: { outline: '2px dashed #94a3b8', borderRadius: '0.5rem' }}}
                            onconsider={(e) => handleDndConsider(list.id, e)}
                            onfinalize={(e) => handleDndFinalize(list.id, e)}
                        >
                            {#each list.cards as card (card.id)}
                                <!-- svelte-ignore a11y_click_events_have_key_events -->
                                <div 
                                    class="bg-white dark:bg-slate-800 p-3 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 cursor-pointer group relative transition-all active:scale-[0.98]"
                                    animate:flip={{duration: flipDurationMs}}
                                    onclick={() => openCardDetail(card)}
                                >
                                    <div class="text-sm font-medium text-slate-800 dark:text-slate-200 mb-1 leading-snug">{card.title}</div>
                                    
                                    <!-- Card Badges/Metadata Preview -->
                                    <div class="flex gap-2 items-center mt-2">
                                        {#if card.priority && card.priority !== 'medium'}
                                            <span class={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${card.priority === 'high' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                                {card.priority}
                                            </span>
                                        {/if}
                                        {#if card.deadline}
                                            <div class="flex items-center text-xs text-slate-400">
                                                <svg class="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                {new Date(card.deadline).toLocaleDateString()}
                                            </div>
                                        {/if}
                                    </div>
                                </div>
                            {/each}
                            
                            <!-- Inline Add Card Form -->
                            {#if addingCardToList === list.id}
                                <div class="mb-2">
                                    <textarea 
                                        bind:value={newCardTitle}
                                        class="w-full p-2 text-sm rounded-lg shadow-sm border border-brand-500 focus:ring-0 outline-none resize-none bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                        placeholder="Enter a title for this card..."
                                        rows="3"
                                        autoFocus
                                        onkeydown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addCard(list.id); } }}
                                    ></textarea>
                                    <div class="flex items-center gap-2 mt-2">
                                        <button onclick={() => addCard(list.id)} class="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded text-sm font-medium shadow-sm">Add Card</button>
                                        <button onclick={() => { addingCardToList = null; newCardTitle = ""; }} class="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500">
                                            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                </div>
                            {/if}
                        </div>

                        <!-- Add Card Footer -->
                        {#if addingCardToList !== list.id}
                            <div class="p-3 pt-2">
                                <button 
                                    onclick={() => { addingCardToList = list.id; newCardTitle = ""; }} 
                                    class="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors w-full p-2 py-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-sm font-medium"
                                >
                                <span class="text-xl leading-none">+</span> Add a card
                                </button>
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>

            <!-- Add List Button -->
            <div class="w-72 flex-shrink-0">
                {#if isAddingList}
                    <div class="bg-gray-100 dark:bg-slate-900 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700" in:fade>
                        <input 
                             type="text" 
                             bind:value={newListTitle}
                             class="w-full px-3 py-2 rounded-lg mb-2 focus:ring-2 focus:ring-brand-500 outline-none bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-transparent focus:border-brand-500"
                             placeholder="Enter list title..."
                             autoFocus
                             onkeydown={(e) => { if(e.key === 'Enter') addList(); }}
                        />
                        <div class="flex items-center gap-2">
                            <button onclick={addList} class="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded font-medium text-sm shadow-sm">Add List</button>
                            <button onclick={() => isAddingList = false} class="p-1.5 hover:bg-slate-300 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-400">
                                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                    </div>
                {:else}
                    <button 
                        onclick={() => isAddingList = true}
                        class="w-full bg-white/20 hover:bg-white/30 text-white font-medium p-3 rounded-xl backdrop-blur-sm text-left flex items-center gap-2 transition-colors border border-white/10 shadow-sm"
                    >
                         <span class="text-xl leading-none">+</span> Add another list
                    </button>
                {/if}
            </div>
            
        </div>
    </main>
</div>

{#if addingCardDetail}
    <CardDetailModal card={addingCardDetail} close={() => addingCardDetail = null} />
{/if}

<style>
    /* Custom Scrollbar for better aesthetics on lists */
    .custom-scrollbar::-webkit-scrollbar {
        width: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
        background-color: rgba(156, 163, 175, 0.5);
        border-radius: 20px;
    }
    .custom-scrollbar:hover::-webkit-scrollbar-thumb {
        background-color: rgba(156, 163, 175, 0.8);
    }
</style>
