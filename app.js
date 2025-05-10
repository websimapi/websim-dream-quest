// Import Websim abilities
import * as tweaks from 'tweaks';
import * as aiInference from 'ai-inference';
import * as multiplayer from 'multiplayer';
import * as database from 'database';

// Initialize application state
let appState = {
    currentUser: null,
    currentScreen: 'welcome-screen',
    story: {
        id: null,
        title: '',
        premise: '',
        setting: '',
        currentScene: null,
        characters: [],
        narrative: [],
        inventory: []
    },
    ui: {
        settingSelected: null,
        selectedTraits: []
    },
    game: {
        isHost: false,
        participants: []
    }
};

// Configurable tweaks for the game
const config = tweaks.config({
    aiModel: tweaks.select({
        label: 'AI Model',
        options: ['fast', 'balanced', 'powerful'],
        defaultValue: 'balanced'
    }),
    difficultyLevel: tweaks.select({
        label: 'Game Difficulty',
        options: ['easy', 'medium', 'hard'],
        defaultValue: 'medium'
    }),
    narrativeStyle: tweaks.select({
        label: 'Narrative Style',
        options: ['descriptive', 'concise', 'poetic', 'dramatic'],
        defaultValue: 'descriptive'
    }),
    enabledAudioEffects: tweaks.boolean({
        label: 'Enable Audio Effects',
        defaultValue: true
    }),
    maxPlayers: tweaks.number({
        label: 'Max Players',
        min: 1,
        max: 6,
        step: 1,
        defaultValue: 4
    })
});

// DOM elements
const elements = {
    screens: {
        welcome: document.getElementById('welcome-screen'),
        storyCreation: document.getElementById('story-creation'),
        storyExperience: document.getElementById('story-experience'),
        characterCreator: document.getElementById('character-creator')
    },
    buttons: {
        login: document.getElementById('login-btn'),
        createStory: document.getElementById('create-story-btn'),
        joinStory: document.getElementById('join-story-btn'),
        generateWorld: document.getElementById('generate-world-btn'),
        confirmCharacter: document.getElementById('confirm-character-btn'),
        regenerateCharacter: document.getElementById('regenerate-character-btn'),
        customAction: document.getElementById('custom-action-btn'),
        sendChat: document.getElementById('send-chat-btn')
    },
    inputs: {
        storyTitle: document.getElementById('story-title'),
        storyPremise: document.getElementById('story-premise'),
        characterName: document.getElementById('character-name'),
        characterBackground: document.getElementById('character-background'),
        customAction: document.getElementById('custom-action-input'),
        chatInput: document.getElementById('chat-input')
    },
    containers: {
        settingOptions: document.querySelector('.setting-options'),
        traitsSelection: document.querySelector('.traits-selection'),
        actionOptions: document.getElementById('action-options'),
        narrativeContainer: document.getElementById('narrative-container'),
        narrativeText: document.getElementById('narrative-text'),
        chatMessages: document.getElementById('chat-messages'),
        inventoryItems: document.getElementById('inventory-items'),
        characterPortraits: document.getElementById('character-portraits'),
        modalContainer: document.getElementById('modal-container'),
        modalBody: document.getElementById('modal-body'),
        userProfile: document.getElementById('user-profile'),
        username: document.getElementById('username')
    },
    images: {
        sceneImage: document.getElementById('scene-image'),
        characterPreview: document.getElementById('character-preview-img'),
        profilePic: document.getElementById('profile-pic')
    }
};

// Initialize the application
async function initApp() {
    attachEventListeners();
    checkExistingSession();
    preloadAssets();
}

// Event listeners
function attachEventListeners() {
    // Navigation buttons
    elements.buttons.login.addEventListener('click', showLoginModal);
    elements.buttons.createStory.addEventListener('click', () => switchScreen('story-creation'));
    elements.buttons.joinStory.addEventListener('click', showJoinStoryModal);
    elements.buttons.generateWorld.addEventListener('click', generateWorld);
    elements.buttons.confirmCharacter.addEventListener('click', confirmCharacter);
    elements.buttons.regenerateCharacter.addEventListener('click', regenerateCharacter);
    elements.buttons.customAction.addEventListener('click', submitCustomAction);
    elements.buttons.sendChat.addEventListener('click', sendChatMessage);

    // Setting selection
    elements.containers.settingOptions.querySelectorAll('.setting-btn').forEach(btn => {
        btn.addEventListener('click', (e) => selectSetting(e.target));
    });

    // Trait selection
    elements.containers.traitsSelection.querySelectorAll('.trait-btn').forEach(btn => {
        btn.addEventListener('click', (e) => selectTrait(e.target));
    });

    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeModal);
    });

    // Key press events
    elements.inputs.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });

    elements.inputs.customAction.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') submitCustomAction();
    });
}

// Check for existing login session
async function checkExistingSession() {
    try {
        const userData = await database.getCurrentUser();
        if (userData) {
            appState.currentUser = userData;
            updateUserProfile(userData);
        }
    } catch (error) {
        console.error('Error checking session:', error);
    }
}

// Switch between application screens
function switchScreen(screenId) {
    // Hide all screens
    Object.values(elements.screens).forEach(screen => {
        screen.classList.remove('active');
    });

    // Show the requested screen
    document.getElementById(screenId).classList.add('active');
    appState.currentScreen = screenId;

    // Additional actions based on screen
    if (screenId === 'character-creator') {
        generateCharacterImage();
    } else if (screenId === 'story-experience') {
        updateStoryView();
    }
}

// Show login/register modal
function showLoginModal() {
    const modalContent = `
        <h2>Login or Register</h2>
        <div class="form-group">
            <label for="login-username">Username</label>
            <input type="text" id="login-username" placeholder="Enter your username">
        </div>
        <div class="form-group">
            <button id="confirm-login-btn" class="primary-btn">Continue</button>
        </div>
        <p class="text-center">No password needed - this is a demo app</p>
    `;

    showModal(modalContent);

    // Add event listener to the login button
    document.getElementById('confirm-login-btn').addEventListener('click', async () => {
        const username = document.getElementById('login-username').value.trim();
        if (username) {
            await loginUser(username);
            closeModal();
        }
    });
}

// Show join story modal
function showJoinStoryModal() {
    const modalContent = `
        <h2>Join a Story</h2>
        <div class="form-group">
            <label for="story-code">Enter Story Code</label>
            <input type="text" id="story-code" placeholder="Enter the story code">
        </div>
        <div class="form-group">
            <button id="confirm-join-btn" class="primary-btn">Join Adventure</button>
        </div>
    `;

    showModal(modalContent);

    // Add event listener to the join button
    document.getElementById('confirm-join-btn').addEventListener('click', async () => {
        const storyCode = document.getElementById('story-code').value.trim();
        if (storyCode) {
            await joinStory(storyCode);
            closeModal();
        }
    });
}

// Show modal with custom content
function showModal(content) {
    elements.containers.modalBody.innerHTML = content;
    elements.containers.modalContainer.classList.remove('hidden');
}

// Close the modal
function closeModal() {
    elements.containers.modalContainer.classList.add('hidden');
}

// Login user
async function loginUser(username) {
    try {
        // In a real app, you would have authentication here
        const userData = {
            id: `user_${Date.now()}`,
            username: username,
            avatar: 'placeholder.png' // We'll generate this later
        };

        appState.currentUser = userData;
        await database.setCurrentUser(userData);
        updateUserProfile(userData);

        // Generate a profile picture
        generateProfileImage(username);
    } catch (error) {
        console.error('Login error:', error);
        alert('Failed to login. Please try again.');
    }
}

// Update user profile display
function updateUserProfile(userData) {
    elements.buttons.login.classList.add('hidden');
    elements.containers.userProfile.classList.remove('hidden');
    elements.containers.username.textContent = userData.username;
    elements.images.profilePic.src = userData.avatar;
}

// Select a story setting
function selectSetting(button) {
    // Remove selection from all buttons
    elements.containers.settingOptions.querySelectorAll('.setting-btn').forEach(btn => {
        btn.classList.remove('selected');
    });

    // Add selection to clicked button
    button.classList.add('selected');
    appState.ui.settingSelected = button.dataset.setting;

    // If custom setting, show a modal for custom input
    if (button.dataset.setting === 'custom') {
        showCustomSettingModal();
    }
}

// Show custom setting input modal
function showCustomSettingModal() {
    const modalContent = `
        <h2>Custom Setting</h2>
        <div class="form-group">
            <label for="custom-setting">Describe Your Setting</label>
            <textarea id="custom-setting" placeholder="E.g., A cyberpunk world with magic elements..."></textarea>
        </div>
        <div class="form-group">
            <button id="confirm-setting-btn" class="primary-btn">Confirm Setting</button>
        </div>
    `;

    showModal(modalContent);

    // Add event listener to the confirm button
    document.getElementById('confirm-setting-btn').addEventListener('click', () => {
        const customSetting = document.getElementById('custom-setting').value.trim();
        if (customSetting) {
            appState.ui.settingSelected = `custom:${customSetting}`;
            closeModal();
        }
    });
}

// Select a character trait
function selectTrait(button) {
    // Toggle selection
    button.classList.toggle('selected');

    const trait = button.dataset.trait;

    // Update selected traits
    if (button.classList.contains('selected')) {
        // Add trait if not already in array
        if (!appState.ui.selectedTraits.includes(trait)) {
            appState.ui.selectedTraits.push(trait);
        }
    } else {
        // Remove trait
        appState.ui.selectedTraits = appState.ui.selectedTraits.filter(t => t !== trait);
    }
}

// Generate a new world based on inputs
async function generateWorld() {
    const title = elements.inputs.storyTitle.value.trim();
    const premise = elements.inputs.storyPremise.value.trim();
    const setting = appState.ui.settingSelected;

    if (!title || !premise || !setting) {
        alert('Please fill in all fields and select a setting');
        return;
    }

    // Show loading indicator
    elements.buttons.generateWorld.textContent = 'Generating...';
    elements.buttons.generateWorld.disabled = true;

    try {
        // Update story state
        appState.story.title = title;
        appState.story.premise = premise;
        appState.story.setting = setting;
        appState.story.id = `story_${Date.now()}`;
        appState.game.isHost = true;

        // Generate initial scene with AI
        const prompt = `Create the opening scene for an interactive story titled "${title}" with the premise: ${premise}. Setting: ${setting.replace('custom:', '')}. Write a compelling opening paragraph that sets the scene and draws the player in.`;

        const response = await aiInference.generateText({
            model: config.aiModel,
            prompt: prompt,
            maxTokens: 300
        });

        appState.story.narrative.push(response.text);
        appState.story.currentScene = {
            text: response.text,
            image: 'placeholder-scene.png', // Will be generated later
            actions: generateInitialActions(setting)
        };

        // Create multiplayer room
        const room = await multiplayer.createRoom({
            name: title,
            maxUsers: config.maxPlayers,
            metadata: {
                storyId: appState.story.id,
                title: title,
                setting: setting,
                premise: premise
            }
        });

        // Store story data in database
        await database.setItem(`stories/${appState.story.id}`, {
            title: title,
            premise: premise,
            setting: setting,
            hostId: appState.currentUser.id,
            created: new Date().toISOString(),
            roomId: room.id
        });

        // Generate scene image
        generateSceneImage();

        // Move to character creation
        switchScreen('character-creator');
    } catch (error) {
        console.error('Error generating world:', error);
        alert('Failed to generate world. Please try again.');
    } finally {
        elements.buttons.generateWorld.textContent = 'Generate World';
        elements.buttons.generateWorld.disabled = false;
    }
}

// Generate initial action options based on setting
function generateInitialActions(setting) {
    let actions = [
        { text: 'Explore the surroundings', id: 'explore' },
        { text: 'Call out for anyone nearby', id: 'call_out' }
    ];

    // Add setting-specific actions
    if (setting.includes('fantasy')) {
        actions.push({ text: 'Check your magical abilities', id: 'check_magic' });
    } else if (setting.includes('scifi')) {
        actions.push({ text: 'Check your tech gadgets', id: 'check_tech' });
    } else if (setting.includes('horror')) {
        actions.push({ text: 'Find a hiding spot', id: 'hide' });
    } else if (setting.includes('mystery')) {
        actions.push({ text: 'Search for clues', id: 'search_clues' });
    }

    return actions;
}

// Generate a character image
async function generateCharacterImage() {
    elements.buttons.regenerateCharacter.textContent = 'Generating...';
    elements.buttons.regenerateCharacter.disabled = true;

    try {
        // Determine character description based on setting
        let settingDesc = appState.story.setting.replace('custom:', '');
        let prompt = `A character portrait in ${settingDesc} setting, digital art style, centered composition`;

        const imageData = await aiInference.generateImage({
            prompt: prompt,
            width: 512,
            height: 512
        });

        elements.images.characterPreview.src = imageData.url;
    } catch (error) {
        console.error('Error generating character image:', error);
        alert('Failed to generate character image. Using placeholder instead.');
    } finally {
        elements.buttons.regenerateCharacter.textContent = 'Regenerate';
        elements.buttons.regenerateCharacter.disabled = false;
    }
}

// Generate a new character image with the regenerate button
function regenerateCharacter() {
    generateCharacterImage();
}

// Confirm character creation and start the game
async function confirmCharacter() {
    const name = elements.inputs.characterName.value.trim();
    const background = elements.inputs.characterBackground.value.trim();

    if (!name) {
        alert('Please enter a character name');
        return;
    }

    // Create character object
    const character = {
        id: `char_${Date.now()}`,
        name: name,
        background: background || 'A mysterious traveler with an unknown past.',
        traits: appState.ui.selectedTraits,
        image: elements.images.characterPreview.src,
        userId: appState.currentUser.id
    };

    // Add character to story
    appState.story.characters.push(character);

    // Store character in database
    await database.setItem(`stories/${appState.story.id}/characters/${character.id}`, character);

    // If multiplayer, notify others about the new character
    if (appState.game.isHost) {
        multiplayer.broadcast({
            type: 'character_joined',
            character: character
        });
    }

    // Generate scene image if not already generated
    if (elements.images.sceneImage.src.includes('placeholder')) {
        generateSceneImage();
    }

    // Switch to story experience screen
    switchScreen('story-experience');
}

// Generate a scene image based on the current narrative
async function generateSceneImage() {
    try {
        const currentNarrative = appState.story.currentScene?.text || appState.story.narrative[0];
        const setting = appState.story.setting.replace('custom:', '');

        const prompt = `A scene from a ${setting} setting: ${currentNarrative.substring(0, 100)}. Cinematic, detailed, digital art style.`;

        const imageData = await aiInference.generateImage({
            prompt: prompt,
            width: 768,
            height: 512
        });

        elements.images.sceneImage.src = imageData.url;
    } catch (error) {
        console.error('Error generating scene image:', error);
        // Keep using placeholder if generation fails
    }
}

// Generate a profile image for the user
async function generateProfileImage(username) {
    try {
        const prompt = `Simple avatar for user ${username}, minimal, icon style, centered face, solid color background`;

        const imageData = await aiInference.generateImage({
            prompt: prompt,
            width: 256,
            height: 256
        });

        // Update user avatar
        appState.currentUser.avatar = imageData.url;
        elements.images.profilePic.src = imageData.url;

        // Update in database
        await database.setItem(`users/${appState.currentUser.id}`, appState.currentUser);
    } catch (error) {
        console.error('Error generating profile image:', error);
        // Keep using placeholder if generation fails
    }
}

// Join an existing story
async function joinStory(storyCode) {
    try {
        // Check if user is logged in
        if (!appState.currentUser) {
            alert('Please login first');
            showLoginModal();
            return;
        }

        // Look up story in database
        const storyData = await database.getItem(`stories/${storyCode}`);

        if (!storyData) {
            alert('Story not found. Please check the code and try again.');
            return;
        }

        // Join the multiplayer room
        const room = await multiplayer.joinRoom(storyData.roomId);

        // Update app state
        appState.story.id = storyCode;
        appState.story.title = storyData.title;
        appState.story.premise = storyData.premise;
        appState.story.setting = storyData.setting;
        appState.game.isHost = false;

        // Load characters and current state
        const charactersData = await database.getItem(`stories/${storyCode}/characters`);
        if (charactersData) {
            appState.story.characters = Object.values(charactersData);
        }

        const narrativeData = await database.getItem(`stories/${storyCode}/narrative`);
        if (narrativeData) {
            appState.story.narrative = narrativeData;
            appState.story.currentScene = {
                text: narrativeData[narrativeData.length - 1],
                actions: generateInitialActions(storyData.setting)
            };
        }

        // Setup event listeners for multiplayer
        setupMultiplayerEvents();

        // Move to character creation
        switchScreen('character-creator');
    } catch (error) {
        console.error('Error joining story:', error);
        alert('Failed to join story. Please try again.');
    }
}

// Set up event listeners for multiplayer
function setupMultiplayerEvents() {
    multiplayer.onMessage(message => {
        switch (message.type) {
            case 'character_joined':
                // Add new character to the story
                const existingChar = appState.story.characters.find(c => c.id === message.character.id);
                if (!existingChar) {
                    appState.story.characters.push(message.character);
                    addCharacterPortrait(message.character);
                    addSystemChatMessage(`${message.character.name} has joined the adventure!`);
                }
                break;

            case 'narrative_update':
                // Update narrative with new content
                appState.story.narrative.push(message.text);
                appState.story.currentScene = {
                    text: message.text,
                    actions: message.actions || []
                };
                updateStoryView();
                break;

            case 'chat_message':
                // Display chat message
                addChatMessage(message.userId, message.username, message.text);
                break;

            case 'action_taken':
                // Show action notification
                addSystemChatMessage(`${message.characterName} ${message.actionText}`);
                break;
        }
    });

    multiplayer.onUserJoin(user => {
        appState.game.participants.push(user);
        addSystemChatMessage(`${user.name} has connected`);
    });

    multiplayer.onUserLeave(user => {
        appState.game.participants = appState.game.participants.filter(p => p.id !== user.id);
        addSystemChatMessage(`${user.name} has disconnected`);
    });
}

// Update the story view with current state
function updateStoryView() {
    // Update narrative text
    if (appState.story.currentScene && appState.story.currentScene.text) {
        elements.containers.narrativeText.textContent = appState.story.currentScene.text;
    }

    // Update action buttons
    elements.containers.actionOptions.innerHTML = '';
    if (appState.story.currentScene && appState.story.currentScene.actions) {
        appState.story.currentScene.actions.forEach(action => {
            const actionButton = document.createElement('button');
            actionButton.classList.add('action-btn');
            actionButton.textContent = action.text;
            actionButton.dataset.actionId = action.id;
            actionButton.addEventListener('click', () => takeAction(action));
            elements.containers.actionOptions.appendChild(actionButton);
        });
    }

    // Update character portraits
    elements.containers.characterPortraits.innerHTML = '';
    appState.story.characters.forEach(character => {
        addCharacterPortrait(character);
    });

    // Update inventory if needed
    updateInventoryDisplay();
}

// Add a character portrait to the UI
function addCharacterPortrait(character) {
    const portraitImg = document.createElement('img');
    portraitImg.src = character.image;
    portraitImg.alt = character.name;
    portraitImg.title = character.name;
    portraitImg.classList.add('character-portrait');
    portraitImg.dataset.characterId = character.id;
    elements.containers.characterPortraits.appendChild(portraitImg);
}

// Update inventory display
function updateInventoryDisplay() {
    elements.containers.inventoryItems.innerHTML = '';

    // Group items by type
    const itemCounts = {};
    appState.story.inventory.forEach(item => {
        if (itemCounts[item.id]) {
            itemCounts[item.id].count++;
        } else {
            itemCounts[item.id] = {
                item: item,
                count: 1
            };
        }
    });

    // Create inventory items
    Object.values(itemCounts).forEach(itemData => {
        const itemElement = document.createElement('div');
        itemElement.classList.add('inventory-item');
        itemElement.title = itemData.item.name;
        itemElement.dataset.itemId = itemData.item.id;

        // Item image or icon
        const itemImg = document.createElement('img');
        itemImg.src = itemData.item.image || 'placeholder-item.png';
        itemImg.alt = itemData.item.name;
        itemElement.appendChild(itemImg);

        // Item count badge if more than 1
        if (itemData.count > 1) {
            const countBadge = document.createElement('span');
            countBadge.classList.add('item-count');
            countBadge.textContent = itemData.count;
            itemElement.appendChild(countBadge);
        }

        // Add click event to show item details
        itemElement.addEventListener('click', () => showItemDetails(itemData.item));

        elements.containers.inventoryItems.appendChild(itemElement);
    });
}

// Show item details in a modal
function showItemDetails(item) {
    const modalContent = `
        <h2>${item.name}</h2>
        <div class="item-details">
            <img src="${item.image || 'placeholder-item.png'}" alt="${item.name}" style="max-width: 100px; display: block; margin: 0 auto 15px;">
            <p>${item.description}</p>
        </div>
        <div class="form-group mt-20">
            <button id="use-item-btn" class="primary-btn">Use Item</button>
            <button id="examine-item-btn" class="secondary-btn">Examine Closer</button>
        </div>
    `;

    showModal(modalContent);

    // Add event listeners
    document.getElementById('use-item-btn').addEventListener('click', () => useItem(item));
    document.getElementById('examine-item-btn').addEventListener('click', () => examineItem(item));
}

// Use an item from inventory
async function useItem(item) {
    closeModal();

    // Find the current character of the player
    const playerCharacter = appState.story.characters.find(c => c.userId === appState.currentUser.id);
    if (!playerCharacter) return;

    // Generate AI response for using the item
    const prompt = `The character ${playerCharacter.name} uses ${item.name} in the current situation: ${appState.story.currentScene.text}. Describe what happens in a short paragraph.`;

    try {
        const response = await aiInference.generateText({
            model: config.aiModel,
            prompt: prompt,
            maxTokens: 150
        });

        // Add to narrative
        addToNarrative(response.text);

        // Broadcast action to other players
        broadcastAction(playerCharacter.name, `used ${item.name}.`);

        // Remove one instance of the item from inventory
        const itemIndex = appState.story.inventory.findIndex(i => i.id === item.id);
        if (itemIndex >= 0) {
            appState.story.inventory.splice(itemIndex, 1);
            updateInventoryDisplay();
        }
    } catch (error) {
        console.error('Error using item:', error);
    }
}

// Examine an item closely
async function examineItem(item) {
    closeModal();

    // Find the current character of the player
    const playerCharacter = appState.story.characters.find(c => c.userId === appState.currentUser.id);
    if (!playerCharacter) return;

    // Generate AI response for examining the item
    const prompt = `${playerCharacter.name} examines ${item.name} more closely. Describe what they discover or notice that wasn't immediately apparent.`;

    try {
        const response = await aiInference.generateText({
            model: config.aiModel,
            prompt: prompt,
            maxTokens: 100
        });

        // Add system message about the examination
        addSystemChatMessage(`${playerCharacter.name} examines the ${item.name} closely: ${response.text}`);

        // Broadcast action to other players
        broadcastAction(playerCharacter.name, `is closely examining ${item.name}.`);
    } catch (error) {
        console.error('Error examining item:', error);
    }
}

// Take an action in the story
async function takeAction(action) {
    // Find the current character of the player
    const playerCharacter = appState.story.characters.find(c => c.userId === appState.currentUser.id);
    if (!playerCharacter) {
        alert('You need to create a character first!');
        return;
    }

    try {
        // Generate AI response based on the action
        const currentNarrative = appState.story.currentScene.text;
        const settingDesc = appState.story.setting.replace('custom:', '');

        const prompt = `Continue the interactive story in a ${settingDesc} setting. Current situation: ${currentNarrative}\n\nThe character ${playerCharacter.name} chooses to ${action.text}.\n\nDescribe what happens next in a vivid, ${config.narrativeStyle} paragraph, and include a surprising development or discovery. Don't resolve the situation completely - leave it open for further choices.`;

        const response = await aiInference.generateText({
            model: config.aiModel,
            prompt: prompt,
            maxTokens: 300
        });

        // Add to narrative
        addToNarrative(response.text);

        // Generate new possible actions
        const newActionsPrompt = `Based on this situation: ${response.text}\n\nGenerate 3-4 possible actions the character could take next. Each action should be a short phrase starting with a verb. Format as a JSON array of objects, each with 'text' and 'id' properties.`;

        const actionsResponse = await aiInference.generateText({
            model: config.aiModel,
            prompt: newActionsPrompt,
            maxTokens: 150
        });

        let newActions = [];
        try {
            // Try to parse JSON actions
            newActions = JSON.parse(actionsResponse.text);
        } catch (e) {
            // Fallback to default actions if parsing fails
            console.error('Failed to parse actions JSON', e);
            newActions = [
                { text: 'Continue forward', id: 'continue' },
                { text: 'Look around', id: 'look_around' },
                { text: 'Rest for a moment', id: 'rest' }
            ];
        }

        // Update current scene
        appState.story.currentScene = {
            text: response.text,
            actions: newActions
        };

        // Broadcast action to other players
        broadcastAction(playerCharacter.name, action.text);

        // Update story state in database
        updateStoryInDatabase();

        // Update UI
        updateStoryView();

        // Generate new scene image occasionally (1 in 3 chance)
        if (Math.random() < 0.3) {
            generateSceneImage();
        }

        // Randomly generate item discovery (1 in 5 chance)
        if (Math.random() < 0.2) {
            generateItemDiscovery();
        }
    } catch (error) {
        console.error('Error taking action:', error);
        alert('Failed to process action. Please try again.');
    }
}

// Submit a custom action
async function submitCustomAction() {
    const customActionText = elements.inputs.customAction.value.trim();

    if (!customActionText) return;

    // Create an action object
    const customAction = {
        text: customActionText,
        id: `custom_${Date.now()}`
    };

    // Take the action
    await takeAction(customAction);

    // Clear the input
    elements.inputs.customAction.value = '';
}

// Add new text to the narrative
function addToNarrative(text) {
    appState.story.narrative.push(text);

    // If this is the host, broadcast to other players
    if (appState.game.isHost) {
        multiplayer.broadcast({
            type: 'narrative_update',
            text: text,
            actions: appState.story.currentScene.actions
        });
    }
}

// Send a chat message
function sendChatMessage() {
    const chatText = elements.inputs.chatInput.value.trim();

    if (!chatText || !appState.currentUser) return;

    // Find the player's character
    const playerCharacter = appState.story.characters.find(c => c.userId === appState.currentUser.id);
    const characterName = playerCharacter ? playerCharacter.name : appState.currentUser.username;

    // Add to chat display
    addChatMessage(appState.currentUser.id, characterName, chatText);

    // Broadcast to other players
    multiplayer.broadcast({
        type: 'chat_message',
        userId: appState.currentUser.id,
        username: characterName,
        text: chatText
    });

    // Clear input
    elements.inputs.chatInput.value = '';
}

// Add a message to the chat display
function addChatMessage(userId, username, text) {
    const chatMessage = document.createElement('div');
    chatMessage.classList.add('chat-message');

    // Determine if this is the current user
    if (userId === appState.currentUser?.id) {
        chatMessage.classList.add('user');
    } else {
        chatMessage.classList.add('other');
    }

    chatMessage.innerHTML = `<strong>${username}:</strong> ${text}`;
    elements.containers.chatMessages.appendChild(chatMessage);

    // Auto-scroll to bottom
    elements.containers.chatMessages.scrollTop = elements.containers.chatMessages.scrollHeight;
}

// Add a system message to the chat
function addSystemChatMessage(text) {
    const chatMessage = document.createElement('div');
    chatMessage.classList.add('chat-message', 'system');
    chatMessage.style.fontStyle = 'italic';
    chatMessage.style.color = '#777';
    chatMessage.textContent = text;

    elements.containers.chatMessages.appendChild(chatMessage);
    elements.containers.chatMessages.scrollTop = elements.containers.chatMessages.scrollHeight;
}

// Broadcast an action to other players
function broadcastAction(characterName, actionText) {
    multiplayer.broadcast({
        type: 'action_taken',
        characterName: characterName,
        actionText: actionText
    });
}

// Update story in database
async function updateStoryInDatabase() {
    try {
        // Save narrative
        await database.setItem(`stories/${appState.story.id}/narrative`, appState.story.narrative);

        // Save current scene
        await database.setItem(`stories/${appState.story.id}/currentScene`, appState.story.currentScene);

        // Save inventory if it exists
        if (appState.story.inventory.length > 0) {
            await database.setItem(`stories/${appState.story.id}/inventory`, appState.story.inventory);
        }
    } catch (error) {
        console.error('Error updating story in database:', error);
    }
}

// Generate a random item discovery
async function generateItemDiscovery() {
    try {
        // Generate item details based on the setting and current situation
        const settingDesc = appState.story.setting.replace('custom:', '');
        const currentScene = appState.story.currentScene.text;

        const prompt = `Generate a random item that could be discovered in this ${settingDesc} setting, based on the current situation: ${currentScene.substring(0, 100)}. Format as JSON with properties: id (string), name (string), description (string), and usage (string).`;

        const response = await aiInference.generateText({
            model: config.aiModel,
            prompt: prompt,
            maxTokens: 150
        });

        let itemData;
        try {
            // Try to parse JSON item
            itemData = JSON.parse(response.text);
        } catch (e) {
            console.error('Failed to parse item JSON', e);
            return;
        }

        // Generate item image
        const imagePrompt = `A ${itemData.name} in ${settingDesc} style, isolated on transparent background, detailed item illustration`;

        const imageData = await aiInference.generateImage({
            prompt: imagePrompt,
            width: 256,
            height: 256
        });

        // Add image URL to item data
        itemData.image = imageData.url;

        // Add item to inventory
        appState.story.inventory.push(itemData);

        // Update inventory display
        updateInventoryDisplay();

        // Add notification
        addSystemChatMessage(`You found a ${itemData.name}!`);

        // Add to narrative if main player
        if (appState.game.isHost) {
            const itemNarrative = `As you proceed, you notice something interesting. ${itemData.name} - ${itemData.description}`;
            addToNarrative(itemNarrative);
        }
    } catch (error) {
        console.error('Error generating item discovery:', error);
    }
}

// Preload some assets
function preloadAssets() {
    // Create placeholders for items that will be generated later
    const placeholders = [
        'placeholder.png',
        'placeholder-scene.png',
        'placeholder-character.png',
        'placeholder-item.png'
    ];

    placeholders.forEach(placeholder => {
        generatePlaceholderImage(placeholder);
    });
}

// Generate a simple placeholder image
async function generatePlaceholderImage(filename) {
    // Basic placeholder colors for different types
    let color = '#7e57c2'; // Default purple
    let size = [256, 256];

    if (filename.includes('scene')) {
        color = '#26c6da'; // Blue for scenes
        size = [768, 512];
    } else if (filename.includes('character')) {
        color = '#66bb6a'; // Green for characters
        size = [400, 400];
    } else if (filename.includes('item')) {
        color = '#ffca28'; // Yellow for items
        size = [128, 128];
    }

    // Create simple placeholder with text
    const canvas = document.createElement('canvas');
    canvas.width = size[0];
    canvas.height = size[1];
    const ctx = canvas.getContext('2d');

    // Fill background
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Add text
    ctx.fillStyle = 'white';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Loading...', canvas.width / 2, canvas.height / 2);

    // Convert to data URL
    const dataUrl = canvas.toDataURL('image/png');

    // Set as source for placeholder images
    document.querySelectorAll(`img[src="${filename}"]`).forEach(img => {
        img.src = dataUrl;
    });
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);