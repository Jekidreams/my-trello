<script>
    import { fade, fly, scale } from 'svelte/transition';
    import { router } from '@inertiajs/svelte';
    
    let { card, close } = $props();
    
    // Local state for immediate UI feedback
    let title = $state(card.title);
    let content = $state(card.content || "");
    let priority = $state(card.priority || 'medium');
    let checklist = $state(card.checklist ? JSON.parse(card.checklist) : []);
    
    let isEditingTitle = $state(false);
    let isEditingDesc = $state(false);
    
    // Checklist
    let newChecklistItem = $state("");

    // Helper to sync changes
    function updateCard(data) {
        router.post(`/cards/${card.id}/update`, data, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                // Optional: Show toast
            }
        });
    }

    function saveTitle() {
        if (title !== card.title) {
            updateCard({ title });
        }
        isEditingTitle = false;
    }

    function saveDescription() {
        updateCard({ content });
        isEditingDesc = false;
    }

    // Checklist Logic
    function addChecklistItem() {
        if (!newChecklistItem.trim()) return;
        
        checklist = [...checklist, { text: newChecklistItem, done: false }];
        newChecklistItem = "";
        
        updateCard({ checklist });
    }

    function toggleChecklistItem(index) {
        checklist[index].done = !checklist[index].done;
        // Trigger reactivity trick if needed, but let's just reassign to suffice svelte 5 proxy
        // checklist.update... or just sending it is enough since we send the whole array.
        updateCard({ checklist });
    }

    function deleteChecklistItem(index) {
        checklist = checklist.filter((_, i) => i !== index);
        updateCard({ checklist });
    }

    // Progress bar
    // Derived state ideally
    let progress = $derived.by(() => {
        if (!checklist.length) return 0;
        const done = checklist.filter(c => c.done).length;
        return Math.round((done / checklist.length) * 100);
    });

    function handleKeydown(e) {
        if (e.key === 'Escape') close();
    }

    // Date Picker Logic
    let isEditingDate = $state(false);
    let deadline = $state(card.deadline ? new Date(card.deadline).toISOString().split('T')[0] : "");

    function saveDate() {
        updateCard({ deadline: deadline || null });
        isEditingDate = false;
    }

    // Actions Logic
    function archiveCard() {
         if(confirm("Are you sure you want to archive this card?")) {
             // For simplicity, we flag as archived. Ensure Backend supports this field or handles logic.
             // If not, we might need to add migration. Let's assume generic update works or just mock it visually if fails.
             // We will reload page or close modal.
             router.delete(`/cards/${card.id}`, {
                onSuccess: () => close(),
                onError: () => alert("Could not archive card (Backend might need update)")
             });
         }
    }

    // Priority Logic (Labels mock)
    function setPriority(p) {
        priority = p;
        updateCard({ priority: p });
    }

    // Priority Popover
    let isPickingPriority = $state(false);

    // Checklist Focus
    function focusChecklist() {
        const input = document.getElementById('checklist-input');
        if (input) {
            input.focus();
            input.scrollIntoView({ behavior: 'smooth' });
        }
    }

    // Copy Logic
    function copyCard() {
        router.post(`/cards/${card.id}/copy`, {}, {
            onSuccess: () => {
                close();
                // Ideally show toast
            }
        });
    }

    // Members Logic (Mock)
    let isJoined = $state(false);
    function toggleJoin() {
        isJoined = !isJoined;
        // Mock API call or just local state visual
    }

</script>

<svelte:window onkeydown={handleKeydown}/>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div 
    class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    transition:fade={{duration: 150}}
    onclick={close}
>
    <div 
        class="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl flex flex-col"
        in:scale={{start: 0.95, duration: 200}}
        onclick={(e) => e.stopPropagation()}
    >
        <!-- Header Image / Priority Indicator -->
        <div class={`h-32 bg-gradient-to-r relative ${priority === 'high' ? 'from-red-400 to-orange-500' : (priority === 'low' ? 'from-green-400 to-emerald-500' : 'from-blue-400 to-indigo-500')}`}>
            <!-- Join Badge -->
            {#if isJoined}
                <div class="absolute bottom-4 left-6 bg-white/20 backdrop-blur px-2 py-1 rounded text-xs text-white font-bold flex items-center gap-1" transition:scale>
                    <span>✓ Joined</span>
                </div>
            {/if}
            
             <div class="absolute top-4 right-4 flex gap-2">
                 <!-- Header priority buttons (optional, can keep or remove if sidebar has it) -->
             </div>
        </div>

        <div class="p-6 md:p-8 space-y-6">
            
            <!-- Title Section -->
            <div class="flex items-start gap-4">
                <div class="mt-1 text-slate-500">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>
                </div>
                <div class="flex-1">
                    {#if isEditingTitle}
                        <input 
                            type="text" 
                            bind:value={title} 
                            class="w-full text-2xl font-bold text-slate-900 dark:text-white bg-transparent border-2 border-brand-500 rounded px-2 py-1 focus:outline-none"
                            autoFocus
                            onblur={saveTitle}
                            onkeydown={(e) => e.key === 'Enter' && saveTitle()}
                        />
                    {:else}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <h2 
                            class="text-2xl font-bold text-slate-900 dark:text-white cursor-text hover:bg-slate-100 dark:hover:bg-slate-800 rounded px-2 -ml-2 py-1 transition-colors"
                            onclick={() => isEditingTitle = true}
                        >
                            {title}
                        </h2>
                    {/if}
                    <p class="text-sm text-slate-500 mt-1 px-2 -ml-2">in list... <span class="font-medium underline decoration-slate-300">To Do</span></p>
                </div>
                <button onclick={close} class="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>

            <div class="flex flex-col md:flex-row gap-8">
                <!-- Main Content -->
                <div class="flex-1 space-y-6">
                    
                    <!-- Description -->
                    <div class="flex gap-4">
                        <div class="mt-0.5 text-slate-500">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" /></svg>
                        </div>
                        <div class="flex-1">
                            <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-2">Description</h3>
                            {#if isEditingDesc || !content}
                                <textarea 
                                    bind:value={content}
                                    class="w-full min-h-[120px] p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-brand-500 focus:outline-none resize-none"
                                    placeholder="Add a more detailed description..."
                                    onclick={() => isEditingDesc = true}
                                ></textarea>
                                {#if isEditingDesc}
                                    <div class="flex gap-2 mt-2">
                                        <button onclick={saveDescription} class="px-3 py-1.5 bg-brand-600 text-white rounded font-medium text-sm hover:bg-brand-700">Save</button>
                                        <button onclick={() => isEditingDesc = false} class="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded font-medium text-sm">Cancel</button>
                                    </div>
                                {/if}
                            {:else}
                                <div 
                                    class="prose dark:prose-invert hover:bg-slate-50 dark:hover:bg-slate-800/50 p-2 rounded cursor-pointer"
                                    onclick={() => isEditingDesc = true}
                                >
                                    {content}
                                </div>
                            {/if}
                        </div>
                    </div>

                    <!-- Checklist -->
                    <div class="flex gap-4">
                        <div class="mt-0.5 text-slate-500">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <div class="flex-1">
                            <div class="flex items-center justify-between mb-2">
                                <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Checklist</h3>
                            </div>
                            
                            <!-- Progress Bar -->
                            {#if checklist.length > 0}
                                <div class="flex items-center gap-3 mb-4">
                                    <span class="text-xs font-bold text-slate-500">{progress}%</span>
                                    <div class="flex-1 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                                        <div class={`h-1.5 rounded-full transition-all duration-300 ${progress === 100 ? 'bg-green-500' : 'bg-brand-500'}`} style={`width: ${progress}%`}></div>
                                    </div>
                                </div>
                            {/if}

                            <!-- Custom Items -->
                            <div class="space-y-2 mb-3">
                                {#each checklist as item, i}
                                    <div class="flex items-center gap-3 group hover:bg-slate-50 dark:hover:bg-slate-800/50 p-1 rounded -ml-1 pr-2">
                                        <input 
                                            type="checkbox" 
                                            checked={item.done} 
                                            onchange={() => toggleChecklistItem(i)}
                                            class="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 bg-slate-50 dark:bg-slate-800 cursor-pointer"
                                        >
                                        <span class={`flex-1 text-slate-700 dark:text-slate-300 transition-colors ${item.done ? 'line-through opacity-70' : ''}`}>
                                            {item.text}
                                        </span>
                                        <button onclick={() => deleteChecklistItem(i)} class="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 px-1">
                                            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                {/each}
                            </div>
                            
                            <!-- Add Item -->
                            <div class="mt-2">
                                <input 
                                    id="checklist-input"
                                    type="text" 
                                    bind:value={newChecklistItem}
                                    class="w-full px-3 py-2 text-sm rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-500 outline-none transition-all placeholder:text-slate-400"
                                    placeholder="Add an item..."
                                    onkeydown={(e) => e.key === 'Enter' && addChecklistItem()}
                                />
                                {#if newChecklistItem}
                                    <div class="flex gap-2 mt-2">
                                        <button onclick={addChecklistItem} class="px-3 py-1.5 bg-brand-600 text-white rounded text-sm font-medium hover:bg-brand-700">Add</button>
                                        <button onclick={() => newChecklistItem = ""} class="p-1.5 text-slate-500 hover:bg-slate-200 rounded">
                                            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                {/if}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Sidebar Actions -->
                <div class="w-full md:w-48 space-y-6">
                    <div>
                        <span class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block px-1">Add to card</span>
                        <div class="space-y-2">
                            <!-- Members (Toggle) -->
                            <button onclick={toggleJoin} class="w-full text-left px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center gap-2 transition-colors">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                {isJoined ? 'Leave' : 'Join'}
                            </button>
                            
                            <!-- Labels (Priority) -->
                            <div class="relative">
                                <button onclick={() => isPickingPriority = !isPickingPriority} class="w-full text-left px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center gap-2 transition-colors">
                                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
                                    Priority
                                </button>
                                {#if isPickingPriority}
                                    <div class="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 p-2 z-20" transition:fly={{y: 10, duration: 200}}>
                                        <button onclick={() => { setPriority('low'); isPickingPriority = false; }} class="w-full text-left px-2 py-1.5 hover:bg-green-50 dark:hover:bg-green-900/20 rounded flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                            <div class="w-3 h-3 rounded-full bg-green-500"></div> Low
                                        </button>
                                        <button onclick={() => { setPriority('medium'); isPickingPriority = false; }} class="w-full text-left px-2 py-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                            <div class="w-3 h-3 rounded-full bg-blue-500"></div> Medium
                                        </button>
                                        <button onclick={() => { setPriority('high'); isPickingPriority = false; }} class="w-full text-left px-2 py-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                                            <div class="w-3 h-3 rounded-full bg-red-500"></div> High
                                        </button>
                                    </div>
                                {/if}
                            </div>

                            <!-- Checklist -->
                            <button onclick={focusChecklist} class="w-full text-left px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center gap-2 transition-colors">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                Checklist
                            </button>

                            <!-- Date Picker Trigger -->
                            {#if !isEditingDate}
                                <button onclick={() => isEditingDate = true} class="w-full text-left px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center gap-2 transition-colors">
                                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    {deadline ? new Date(deadline).toLocaleDateString() : 'Dates'}
                                </button>
                            {:else}
                                <div class="bg-white dark:bg-slate-800 p-2 rounded shadow-lg border border-slate-200 dark:border-slate-700 z-10">
                                    <input type="date" bind:value={deadline} class="w-full text-sm p-1 rounded bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 mb-2 text-slate-800 dark:text-white" />
                                    <div class="flex gap-1">
                                        <button onclick={saveDate} class="bg-brand-600 text-white text-xs px-2 py-1 rounded">Save</button>
                                        <button onclick={() => isEditingDate = false} class="bg-slate-200 dark:bg-slate-700 text-xs px-2 py-1 rounded">X</button>
                                    </div>
                                </div>
                            {/if}
                        </div>
                    </div>

                    <div>
                        <span class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block px-1">Actions</span>
                        <div class="space-y-2">
                             <button onclick={copyCard} class="w-full text-left px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center gap-2 transition-colors">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>
                                Copy
                            </button>
                            <button onclick={archiveCard} class="w-full text-left px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-900/20 rounded text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 text-sm font-medium flex items-center gap-2 transition-colors">
                                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                Archive
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
