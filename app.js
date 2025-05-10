// Import Websim abilities
import * as tweaks from 'tweaks';
import * as aiInference from 'ai-inference';
import * as multiplayer from 'multiplayer';
import * as database from 'database';

console.log('Dream Quest application script loading...');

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
        participants: [],
        room: null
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
    screens: {},
    buttons: {},
    inputs: {},
    containers: {},
    images: {}
};

// Initialize the application
async function initApp() {
    console.log('Initializing application...');
    // Initialize element references
    initializeElementReferences();
    attachEventListeners();
    checkExistingSession();
    preloadAssets();
    console.log('Application initialized!');
}

// Initialize element references
function initializeElementReferences() {
    console.log('Initializing element references...');
    
    // Screens
    elements.screens.welcome = document.getElementById('welcome-screen');
    elements.screens.storyCreation = document.getElementById('story-creation');
    elements.screens.storyExperience = document.getElementById('story-experience');
    elements.screens.characterCreator = document.getElementById('character-creator');
    
    // Buttons
    elements.buttons.login = document.getElementById('login-btn');
    elements.buttons.createStory = document.getElementById('create-story-btn');
    elements.buttons.joinStory = document.getElementById('join-story-btn');
    elements.buttons.generateWorld = document.getElementById('generate-world-btn');
    elements.buttons.confirmCharacter = document.getElementById('confirm-character-btn');
    elements.buttons.regenerateCharacter = document.getElementById('regenerate-character-btn');
    elements.buttons.customAction = document.getElementById('custom-action-btn');
    elements.buttons.sendChat = document.getElementById('send-chat-btn');
    
    // Inputs
    elements.inputs.storyTitle = document.getElementById('story-title');
    elements.inputs.storyPremise = document.getElementById('story-premise');
    elements.inputs.characterName = document.getElementById('character-name');
    elements.inputs.characterBackground = document.getElementById('character-background');
    elements.inputs.customAction = document.getElementById('custom-action-input');
    elements.inputs.chatInput = document.getElementById('chat-input');
    
    // Containers
    elements.containers.settingOptions = document.querySelector('.setting-options');
    elements.containers.traitsSelection = document.querySelector('.traits-selection');
    elements.containers.actionOptions = document.getElementById('action-options');
    elements.containers.narrativeContainer = document.getElementById('narrative-container');
    elements.containers.narrativeText = document.getElementById('narrative-text');
    elements.containers.chatMessages = document.getElementById('chat-messages');
    elements.containers.inventoryItems = document.getElementById('inventory-items');
    elements.containers.characterPortraits = document.getElementById('character-portraits');
    elements.containers.modalContainer = document.getElementById('modal-container');
    elements.containers.modalBody = document.getElementById('modal-body');
    elements.containers.userProfile = document.getElementById('user-profile');
    elements.containers.username = document.getElementById('username');
    
    // Images
    elements.images.sceneImage = document.getElementById('scene-image');
    elements.images.characterPreview = document.getElementById('character-preview-img');
    elements.images.profilePic = document.getElementById('profile-pic');
    
    // Log which elements were not found
    Object.entries(elements).forEach(([category, categoryElements]) => {
        Object.entries(categoryElements).forEach(([elementName, element]) => {
            if (!element) {
                console.error(`Element not found: ${category}.${elementName}`);
            }
        });
    });
    
    console.log('Element references initialized');
}

// Event listeners
function attachEventListeners() {
    console.log('Attaching event listeners...');
    
    // Navigation buttons
    if (elements.buttons.login) {
        elements.buttons.login.addEventListener('click', showLoginModal);
        console.log('Login button listener attached');
    }
    
    if (elements.buttons.createStory) {
        elements.buttons.createStory.addEventListener('click', () => {
            console.log('Create Story button clicked');
            switchScreen('story-creation');
        });
        console.log('Create Story button listener attached');
    }
    
    if (elements.buttons.joinStory) {
        elements.buttons.joinStory.addEventListener('click', showJoinStoryModal);
        console.log('Join Story button listener attached');
    }
    
    if (elements.buttons.generateWorld) {
        elements.buttons.generateWorld.addEventListener('click', generateWorld);
        console.log('Generate World button listener attached');
    }
    
    if (elements.buttons.confirmCharacter) {
        elements.buttons.confirmCharacter.addEventListener('click', confirmCharacter);
        console.log('Confirm Character button listener attached');
    }
    
    if (elements.buttons.regenerateCharacter) {
        elements.buttons.regenerateCharacter.addEventListener('click', regenerateCharacter);
        console.log('Regenerate Character button listener attached');
    }
    
    if (elements.buttons.customAction) {
        elements.buttons.customAction.addEventListener('click', submitCustomAction);
        console.log('Custom Action button listener attached');
    }
    
    if (elements.buttons.sendChat) {
        elements.buttons.sendChat.addEventListener('click', sendChatMessage);
        console.log('Send Chat button listener attached');
    }
    
    // Setting selection
    if (elements.containers.settingOptions) {
        elements.containers.settingOptions.querySelectorAll('.setting-btn').forEach(btn => {
            btn.addEventListener('click', (e) => selectSetting(e.target));
        });
        console.log('Setting buttons listeners attached');
    }
    
    // Trait selection
    if (elements.containers.traitsSelection) {
        elements.containers.traitsSelection.querySelectorAll('.trait-btn').forEach(btn => {
            btn.addEventListener('click', (e) => selectTrait(e.target));
        });
        console.log('Trait buttons listeners attached');
    }
    
    // Modal close buttons
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeModal);
    });
    
    // Key press events
    if (elements.inputs.chatInput) {
        elements.inputs.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendChatMessage();
        });
    }
    
    if (elements.inputs.customAction) {
        elements.inputs.customAction.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') submitCustomAction();
        });
    }
    
    console.log('Event listeners attached');
}

// Check for existing login session
async function checkExistingSession() {
    try {
        console.log('Checking existing session...');
        // Create a simple local storage-based user system for demo purposes
        const savedUser = localStorage.getItem('dreamQuestUser');
        
        if (savedUser) {
            appState.currentUser = JSON.parse(savedUser);
            updateUserProfile(appState.currentUser);
            console.log('User session found:', appState.currentUser);
        } else {
            console.log('No existing user session found');
        }
    } catch (error) {
        console.error('Error checking session:', error);
    }
}

// Switch between application screens
function switchScreen(screenId) {
    console.log(`Switching to screen: ${screenId}`);
    
    // Hide all screens
    Object.values(elements.screens).forEach(screen => {
        if (screen) {
            screen.classList.remove('active');
        } else {
            console.error('Screen element is null or undefined');
        }
    });
    
    // Show the requested screen
    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.add('active');
        appState.currentScreen = screenId;
        console.log(`Successfully activated screen: ${screenId}`);
        
        // Additional actions based on screen
        if (screenId === 'character-creator') {
            generateCharacterImage();
        } else if (screenId === 'story-experience') {
            updateStoryView();
        }
    } else {
        console.error(`Target screen with ID ${screenId} not found`);
    }
}

// Show login/register modal
function showLoginModal() {
    console.log('Showing login modal');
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
    console.log('Showing modal with content');
    elements.containers.modalBody.innerHTML = content;
    elements.containers.modalContainer.classList.remove('hidden');
}

// Close the modal
function closeModal() {
    console.log('Closing modal');
    elements.containers.modalContainer.classList.add('hidden');
}

// Login user
async function loginUser(username) {
    try {
        console.log('Logging in user:', username);
        // Create a simple user object for demo purposes
        const userData = {
            id: `user_${Date.now()}`,
            username: username,
            avatar: 'placeholder.png' // We'll generate this later
        };
        
        appState.currentUser = userData;
        // Save user to local storage for session persistence
        localStorage.setItem('dreamQuestUser', JSON.stringify(userData));
        updateUserProfile(userData);
        
        // Generate a profile picture
        generateProfileImage(username);
        console.log('User logged in successfully:', userData);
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
    console.log('Selecting setting:', button.dataset.setting);
    // Remove selection from all buttons
    elements.containers.settingOptions.querySelectorAll('.setting-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    // Add selection to clicked button
    button.classList.add('selected');
    appState.ui.settingSelected = button.dataset.setting;
    console.log('Setting selected:', appState.ui.settingSelected);
    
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
    
    console.log('Generating world with:', { title, premise, setting });
    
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
        
        console.log('Story state updated, generating opening scene with AI...');
        
        // Generate initial scene with AI
        const prompt = `Create the opening scene for an interactive story titled "${title}" with the premise: ${premise}. Setting: ${setting.replace('custom:', '')}. Write a compelling opening paragraph that sets the scene and draws the player in.`;
        
        try {
            const response = await aiInference.generateText({
                prompt: prompt,
                maxTokens: 300
            });
            
            appState.story.narrative.push(response.text);
            appState.story.currentScene = {
                text: response.text,
                image: 'placeholder-scene.png', // Will be generated later
                actions: generateInitialActions(setting)
            };
            
            console.log('AI generation successful, narrative:', response.text);
        } catch (aiError) {
            console.error('AI generation error:', aiError);
            // Fallback to a default narrative if AI generation fails
            const defaultNarrative = `You find yourself at the beginning of an adventure in a ${setting.replace('custom:', '')} world. The journey ahead is uncertain, but your determination is strong. What will you do next?`;
            
            appState.story.narrative.push(defaultNarrative);
            appState.story.currentScene = {
                text: defaultNarrative,
                image: 'placeholder-scene.png',
                actions: generateInitialActions(setting)
            };
            
            console.log('Using default narrative due to AI error');
        }
        
        // Initialize multiplayer if needed
        try {
            await initializeMultiplayer();
        } catch (mpError) {
            console.error('Multiplayer initialization error:', mpError);
            // Continue in single-player mode if multiplayer fails
        }
        
        // Store story data
        localStorage.setItem(`dreamQuest_story_${appState.story.id}_info`, JSON.stringify({
            title: title,
            premise: premise,
            setting: setting,
            hostId: appState.currentUser?.id || 'anonymous',
            created: new Date().toISOString()
        }));
        
        console.log('Story data saved, generating scene image...');
        
        // Generate scene image
        try {
            await generateSceneImage();
        } catch (imgError) {
            console.error('Scene image generation error:', imgError);
            // Continue with placeholder if image generation fails
        }
        
        console.log('World generation complete, moving to character creation');
        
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
    console.log('Generating character image...');
    elements.buttons.regenerateCharacter.textContent = 'Generating...';
    elements.buttons.regenerateCharacter.disabled = true;
    
    try {
        // Determine character description based on setting
        let settingDesc = appState.story.setting.replace('custom:', '');
        let prompt = `A character portrait in ${settingDesc} setting, digital art style, centered composition`;
        
        console.log('Character image prompt:', prompt);
        
        try {
            const imageData = await aiInference.generateImage({
                prompt: prompt,
                width: 512,
                height: 512
            });
            
            elements.images.characterPreview.src = imageData.url;
            console.log('Character image generated successfully');
        } catch (aiError) {
            console.error('AI image generation error:', aiError);
            // Use fallback placeholder image
            elements.images.characterPreview.src = 'placeholder-character.png';
            console.log('Using placeholder character image');
        }
    } catch (error) {
        console.error('Error generating character image:', error);
        alert('Failed to generate character image. Using placeholder instead.');
        // Make sure we have an image to show
        elements.images.characterPreview.src = 'placeholder-character.png';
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
    
    // Update story in database
    updateStoryInDatabase();
    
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
    console.log('Generating scene image...');
    try {
        const currentNarrative = appState.story.currentScene?.text || appState.story.narrative[0];
        const setting = appState.story.setting.replace('custom:', '');
        
        const prompt = `A scene from a ${setting} setting: ${currentNarrative.substring(0, 100)}. Cinematic, detailed, digital art style.`;
        
        console.log('Scene image prompt:', prompt);
        
        try {
            const imageData = await aiInference.generateImage({
                prompt: prompt,
                width: 768,
                height: 512
            });
            
            elements.images.sceneImage.src = imageData.url;
            console.log('Scene image generated successfully');
        } catch (aiError) {
            console.error('AI image generation error:', aiError);
            // Keep using placeholder if generation fails
            console.log('Using placeholder scene image');
        }
    } catch (error) {
        console.error('Error generating scene image:', error);
        // Make sure we have an image to show
        elements.images.sceneImage.src = 'placeholder-scene.png';
    }
}

// Generate a profile image for the user
async function generateProfileImage(username) {
    console.log('Generating profile image for:', username);
    try {
        const prompt = `Simple avatar for user ${username}, minimal, icon style, centered face, solid color background`;
        
        console.log('Profile image prompt:', prompt);
        
        try {
            const imageData = await aiInference.generateImage({
                prompt: prompt,
                width: 256,
                height: 256
            });
            
            // Update user avatar
            appState.currentUser.avatar = imageData.url;
            elements.images.profilePic.src = imageData.url;
            
            // Update in localStorage
            localStorage.setItem('dreamQuestUser', JSON.stringify(appState.currentUser));
            console.log('Profile image generated successfully');
        } catch (aiError) {
            console.error('AI image generation error:', aiError);
            // Keep using placeholder if generation fails
            console.log('Using placeholder profile image');
        }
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
        
        console.log('Joining story with code:', storyCode);
        
        // Look up story in localStorage (for demo purposes)
        const storyDataJSON = localStorage.getItem(`dreamQuest_story_${storyCode}_info`);
        
        if (!storyDataJSON) {
            alert('Story not found. Please check the code and try again.');
            return;
        }
        
        const storyData = JSON.parse(storyDataJSON);
        console.log('Found story data:', storyData);
        
        // Update app state
        appState.story.id = storyCode;
        appState.story.title = storyData.title;
        appState.story.premise = storyData.premise;
        appState.story.setting = storyData.setting;
        appState.game.isHost = false;
        
        // Try to join multiplayer room
        let multiplayerJoined = false;
        
        try {
            // Try to join with multiplayer API first
            if (storyData.roomId) {
                appState.game.room = await multiplayer.joinRoom(storyData.roomId);
                multiplayerJoined = true;
                console.log('Joined multiplayer room with ID:', storyData.roomId);
            } else {
                // Try a generic room with the story ID
                appState.game.room = new WebsimSocket();
                await appState.game.room.initialize();
                multiplayerJoined = true;
                console.log('Initialized WebsimSocket for multiplayer');
            }
            
            if (multiplayerJoined) {
                setupMultiplayerEvents();
            }
        } catch (mpError) {
            console.error('Failed to join multiplayer room:', mpError);
            alert('Could not join multiplayer room. You will play in single-player mode.');
        }
        
        // Load story data from localStorage
        try {
            const storyContentJSON = localStorage.getItem(`dreamQuest_story_${storyCode}`);
            if (storyContentJSON) {
                const storyContent = JSON.parse(storyContentJSON);
                if (storyContent.narrative && storyContent.narrative.length > 0) {
                    appState.story.narrative = storyContent.narrative;
                }
                if (storyContent.currentScene) {
                    appState.story.currentScene = storyContent.currentScene;
                } else if (appState.story.narrative.length > 0) {
                    // Create a default scene from the last narrative entry
                    appState.story.currentScene = {
                        text: appState.story.narrative[appState.story.narrative.length - 1],
                        actions: generateInitialActions(storyData.setting)
                    };
                }
                if (storyContent.inventory) {
                    appState.story.inventory = storyContent.inventory;
                }
                console.log('Loaded story content from storage');
            }
        } catch (storageError) {
            console.error('Error loading story content:', storageError);
        }
        
        console.log('Moving to character creation');
        // Move to character creation
        switchScreen('character-creator');
    } catch (error) {
        console.error('Error joining story:', error);
        alert('Failed to join story. Please try again.');
    }
}

// Initialize multiplayer for the story
async function initializeMultiplayer() {
    try {
        console.log('Initializing multiplayer...');
        
        // Get the multiplayer room object
        // Create a room with the story ID as the name
        const roomParams = {
            name: appState.story.title || 'Dream Quest Story',
            maxUsers: config.maxPlayers || 4,
            metadata: {
                storyId: appState.story.id,
                title: appState.story.title,
                setting: appState.story.setting,
                premise: appState.story.premise
            }
        };
        
        // Try creating a room with the multiplayer API
        try {
            appState.game.room = await multiplayer.createRoom(roomParams);
            console.log('Multiplayer room created:', appState.game.room);
        } catch (createErr) {
            console.error('Error creating multiplayer room:', createErr);
            
            // Try alternate method
            appState.game.room = new WebsimSocket();
            await appState.game.room.initialize();
            console.log('Multiplayer room initialized with WebsimSocket');
        }
        
        // Set up event listeners
        setupMultiplayerEvents();
        
        console.log('Multiplayer initialized successfully');
        return true;
    } catch (error) {
        console.error('Error initializing multiplayer:', error);
        alert('Failed to initialize multiplayer. The game will continue in single-player mode.');
        return false;
    }
}

// Setup event listeners for multiplayer
function setupMultiplayerEvents() {
    if (!appState.game.room) {
        console.error('Cannot setup multiplayer events: room not initialized');
        return;
    }
    
    console.log('Setting up multiplayer events...');
    
    appState.game.room.onmessage = (event) => {
        const data = event.data;
        console.log('Received message:', data);
        
        switch (data.type) {
            case 'connected':
                console.log(`Client connected: ${data.clientId}, ${data.username}`);
                addSystemChatMessage(`${data.username} has connected`);
                break;
                
            case 'disconnected':
                console.log(`Client disconnected: ${data.clientId}, ${data.username}`);
                addSystemChatMessage(`${data.username} has disconnected`);
                break;
                
            case 'character_joined':
                // Add new character to the story
                const existingChar = appState.story.characters.find(c => c.id === data.character.id);
                if (!existingChar) {
                    appState.story.characters.push(data.character);
                    addCharacterPortrait(data.character);
                    addSystemChatMessage(`${data.character.name} has joined the adventure!`);
                }
                break;
                
            case 'narrative_update':
                // Update narrative with new content
                if (data.text) {
                    appState.story.narrative.push(data.text);
                    appState.story.currentScene = {
                        text: data.text,
                        actions: data.actions || []
                    };
                    updateStoryView();
                }
                break;
                
            case 'chat_message':
                // Display chat message
                addChatMessage(data.userId, data.username, data.text);
                break;
                
            case 'action_taken':
                // Show action notification
                addSystemChatMessage(`${data.characterName} ${data.actionText}`);
                break;
                
            default:
                console.log('Unhandled message type:', data.type);
        }
    };
    
    // Subscribe to presence updates for user join/leave events
    appState.game.room.subscribePresence((presence) => {
        console.log('Presence update:', presence);
        // Handle presence updates if needed
    });
    
    console.log('Multiplayer events setup complete');
}

// Broadcast a message to other players
function broadcastMessage(messageData) {
    if (appState.game.room) {
        appState.game.room.send(messageData);
    } else {
        console.warn('Cannot broadcast message: multiplayer not initialized');
    }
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
    
    console.log('Taking action:', action);
    
    try {
        // Generate AI response based on the action
        const currentNarrative = appState.story.currentScene.text;
        const settingDesc = appState.story.setting.replace('custom:', '');
        
        const prompt = `Continue the interactive story in a ${settingDesc} setting. Current situation: ${currentNarrative}\n\nThe character ${playerCharacter.name} chooses to ${action.text}.\n\nDescribe what happens next in a vivid, ${config.narrativeStyle} paragraph, and include a surprising development or discovery. Don't resolve the situation completely - leave it open for further choices.`;
        
        console.log('Generating AI response for action...');
        let responseText;
        
        try {
            // Try using AI generation
            const response = await aiInference.chat.completions.create({
                messages: [
                    {
                        role: "user",
                        content: prompt
                    }
                ]
            });
            
            responseText = response.content;
            console.log('AI generation successful');
        } catch (aiError) {
            console.error('AI generation error:', aiError);
            // Fallback to a default response
            responseText = `As ${playerCharacter.name} decides to ${action.text.toLowerCase()}, the situation changes unexpectedly. There are new possibilities ahead, but also new challenges.`;
            console.log('Using fallback response');
        }
        
        // Add to narrative
        addToNarrative(responseText);
        
        // Generate new possible actions
        let newActions = [
            { text: 'Continue forward', id: 'continue' },
            { text: 'Look around', id: 'look_around' },
            { text: 'Rest for a moment', id: 'rest' }
        ];
        
        try {
            // Try to generate actions with AI
            const actionsPrompt = `Based on this situation: ${responseText}\n\nGenerate 3-4 possible actions the character could take next. Each action should be a short phrase starting with a verb. Format as a JSON array of objects, each with 'text' and 'id' properties.`;
            
            const actionsResponse = await aiInference.chat.completions.create({
                messages: [
                    {
                        role: "user",
                        content: actionsPrompt
                    }
                ],
                json: true
            });
            
            try {
                // Try to parse JSON actions
                const parsedActions = JSON.parse(actionsResponse.content);
                if (Array.isArray(parsedActions) && parsedActions.length > 0) {
                    newActions = parsedActions;
                    console.log('AI-generated actions:', newActions);
                }
            } catch (parseError) {
                console.error('Failed to parse actions JSON', parseError);
                // We'll use the default actions defined above
            }
        } catch (aiError) {
            console.error('Error generating actions with AI:', aiError);
            // We'll use the default actions defined above
        }
        
        // Update current scene
        appState.story.currentScene = {
            text: responseText,
            actions: newActions
        };
        
        // Broadcast action to other players if multiplayer is initialized
        if (appState.game.room) {
            appState.game.room.send({
                type: 'action_taken',
                characterName: playerCharacter.name,
                actionText: action.text
            });
        }
        
        // Update story state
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
        console.log('Updating story in database...');
        
        // For demo purposes, save to local storage
        localStorage.setItem(`dreamQuest_story_${appState.story.id}`, JSON.stringify({
            narrative: appState.story.narrative,
            currentScene: appState.story.currentScene,
            inventory: appState.story.inventory
        }));
        
        console.log('Story updated in database');
    } catch (error) {
        console.error('Error updating story in database:', error);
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

// Generate a random item discovery
async function generateItemDiscovery() {
    console.log('Generating random item discovery...');
    try {
        // Generate item details based on the setting and current situation
        const settingDesc = appState.story.setting.replace('custom:', '');
        const currentScene = appState.story.currentScene.text;
        
        // Default item in case AI generation fails
        let itemData = {
            id: `item_${Date.now()}`,
            name: 'Mysterious Object',
            description: 'A strange item with unknown properties.',
            usage: 'Its purpose is not yet clear.'
        };
        
        try {
            // Try to generate item with AI
            const prompt = `Generate a random item that could be discovered in this ${settingDesc} setting, based on the current situation: ${currentScene.substring(0, 100)}. Format as JSON with properties: id (string), name (string), description (string), and usage (string).`;
            
            const response = await aiInference.chat.completions.create({
                messages: [
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                json: true
            });
            
            try {
                // Try to parse JSON item
                const parsedItem = JSON.parse(response.content);
                if (parsedItem && parsedItem.name) {
                    // Ensure the item has an ID
                    parsedItem.id = parsedItem.id || `item_${Date.now()}`;
                    itemData = parsedItem;
                    console.log('AI-generated item:', itemData);
                }
            } catch (parseError) {
                console.error('Failed to parse item JSON', parseError);
                // We'll use the default item defined above
            }
        } catch (aiError) {
            console.error('AI generation error:', aiError);
            // We'll use the default item defined above
        }
        
        // Try to generate item image
        itemData.image = 'placeholder-item.png'; // Default fallback
        
        try {
            const imagePrompt = `A ${itemData.name} in ${settingDesc} style, isolated on transparent background, detailed item illustration`;
            
            const imageData = await aiInference.generateImage({
                prompt: imagePrompt,
                width: 256,
                height: 256,
                transparent: true
            });
            
            // Add image URL to item data
            itemData.image = imageData.url;
            console.log('Item image generated successfully');
        } catch (imgError) {
            console.error('Error generating item image:', imgError);
            // Keep using the placeholder
        }
        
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
        
        console.log('Item discovery completed');
    } catch (error) {
        console.error('Error generating item discovery:', error);
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);