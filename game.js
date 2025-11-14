// Game Configuration
const CONFIG = {
    PLAYER_SPEED: 0.035,
    PLAYER_SIZE: 0.3,
    PLAYER_HEIGHT: 0.8,
    BOX_SIZE: 0.4,
    PLATFORM_WIDTH: 12,
    PLATFORM_HEIGHT: 0.2,
    PICKUP_DISTANCE: 0.6,
    THROW_FORCE: 0.15,
    GRAVITY: 0.008,
    JUMP_FORCE: 0.25,
    AI_DECISION_INTERVAL: 30,
    HIT_DURATION_FRAMES: 60,
    DROP_DOWN_COOLDOWN: 15,
    WIN_SCORE: 10,
    SPRITE_SIZE_MULTIPLIER: 2.25,
    RESPAWN_POSITIONS: { player1: -4, player2: 4 },
    INITIAL_Y: 1.6
};

const CONTROLS = {
    player1: {
        left: 'a', right: 'd', jump: 'w', drop: 's', pickup: 'e', throw: 'q'
    },
    player2: {
        left: '4', right: '6', jump: '8', drop: '2', pickup: '0', throw: '5'
    }
};

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.engine = new BABYLON.Engine(this.canvas, true);
        this.scene = null;
        this.camera = null;
        this.players = [];
        this.boxes = [];
        this.platforms = [];
        this.gameMode = null;
        this.scores = { player1: 0, player2: 0 };
        this.keys = {};
        this.aiCounter = 0;
        
        this.setupEventListeners();
    }
    
    // ========== INITIALIZATION ==========
    
    setupEventListeners() {
        document.getElementById('singlePlayerBtn').addEventListener('click', () => this.startGame('single'));
        document.getElementById('twoPlayersBtn').addEventListener('click', () => this.startGame('two'));
        window.addEventListener('keydown', (e) => { this.keys[e.key.toLowerCase()] = true; });
        window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });
        window.addEventListener('resize', () => this.engine.resize());
    }
    
    startGame(mode) {
        this.gameMode = mode;
        document.getElementById('menuScreen').classList.add('hidden');
        document.getElementById('scoreBoard').classList.remove('hidden');
        
        this.updateScoreDisplay();
        this.createScene();
        this.createPlatforms();
        this.createPlayers();
        this.createBoxes();
        
        this.engine.runRenderLoop(() => {
            this.update();
            this.scene.render();
        });
    }
    
    createScene() {
        this.scene = new BABYLON.Scene(this.engine);
        this.scene.clearColor = new BABYLON.Color3(0.5, 0.7, 0.9);
        
        this.camera = new BABYLON.FreeCamera('camera', new BABYLON.Vector3(0, 5, -15), this.scene);
        this.camera.setTarget(new BABYLON.Vector3(0, 5, 0));
        this.camera.mode = BABYLON.Camera.ORTHOGRAPHIC_CAMERA;
        
        const aspectRatio = this.engine.getRenderWidth() / this.engine.getRenderHeight();
        const orthoSize = 8;
        this.camera.orthoTop = orthoSize;
        this.camera.orthoBottom = -orthoSize;
        this.camera.orthoLeft = -orthoSize * aspectRatio;
        this.camera.orthoRight = orthoSize * aspectRatio;
        
        const light = new BABYLON.HemisphericLight('light', new BABYLON.Vector3(0, 1, 0), this.scene);
        light.intensity = 1;
    }
    
    createPlatforms() {
        [1, 3, 5, 7, 9].forEach((height, index) => {
            const platform = BABYLON.MeshBuilder.CreateBox(`platform${index}`, {
                width: CONFIG.PLATFORM_WIDTH,
                height: CONFIG.PLATFORM_HEIGHT,
                depth: 0.2
            }, this.scene);
            
            platform.position = new BABYLON.Vector3(0, height, 0);
            const material = new BABYLON.StandardMaterial(`platformMat${index}`, this.scene);
            material.diffuseColor = new BABYLON.Color3(0.3, 0.3, 0.3);
            platform.material = material;
            
            this.platforms.push({ mesh: platform, height: height + CONFIG.PLATFORM_HEIGHT / 2 });
        });
    }
    
    createPlayers() {
        const isAI = this.gameMode === 'single';
        this.players.push(this.createPlayer(CONFIG.RESPAWN_POSITIONS.player1, CONFIG.INITIAL_Y, isAI));
        this.players.push(this.createPlayer(CONFIG.RESPAWN_POSITIONS.player2, CONFIG.INITIAL_Y, false));
    }
    
    createPlayer(x, y, isAI) {
        const player = {
            position: new BABYLON.Vector3(x, y, 0),
            velocity: new BABYLON.Vector3(0, 0, 0),
            direction: new BABYLON.Vector3(0, 0, 0),
            holdingBox: null,
            isAI,
            onGround: false,
            wantsDropDown: false,
            dropDownCooldown: 0,
            aiState: { targetBox: null, wantsThrow: false },
            currentAnimation: 'idle',
            facingDirection: 'east',
            isHit: false,
            hitTimer: 0
        };
        
        const spriteSize = CONFIG.PLAYER_HEIGHT * CONFIG.SPRITE_SIZE_MULTIPLIER;
        const sprite = BABYLON.MeshBuilder.CreatePlane(`playerSprite${this.players.length}`, {
            width: spriteSize,
            height: spriteSize
        }, this.scene);
        
        sprite.position = player.position;
        const material = new BABYLON.StandardMaterial(`spriteMat${this.players.length}`, this.scene);
        material.diffuseTexture = new BABYLON.Texture('walk_east.gif', this.scene);
        material.diffuseTexture.hasAlpha = true;
        material.useAlphaFromDiffuseTexture = true;
        material.backFaceCulling = false;
        sprite.material = material;
        
        player.mesh = sprite;
        player.spriteMaterial = material;
        return player;
    }
    
    createBoxes() {
        for (let i = 0; i < 4; i++) {
            this.createBox(-4.5 + i * 3, 10.5);
        }
    }
    
    createBox(x, y) {
        const box = {
            position: new BABYLON.Vector3(x, y, 0),
            velocity: new BABYLON.Vector3(0, 0, 0),
            isHeld: false,
            holder: null,
            isProjectile: false
        };
        
        const boxMesh = BABYLON.MeshBuilder.CreateBox('box', {
            width: CONFIG.BOX_SIZE,
            height: CONFIG.BOX_SIZE,
            depth: CONFIG.BOX_SIZE
        }, this.scene);
        boxMesh.position = box.position;
        
        const material = new BABYLON.StandardMaterial('boxMat', this.scene);
        material.diffuseColor = new BABYLON.Color3(0.6, 0.4, 0.2);
        boxMesh.material = material;
        
        this.createXMarking(boxMesh);
        box.mesh = boxMesh;
        this.boxes.push(box);
    }
    
    createXMarking(boxMesh) {
        const xMaterial = new BABYLON.StandardMaterial('xMat', this.scene);
        xMaterial.diffuseColor = new BABYLON.Color3(0, 0, 0);
        
        [Math.PI / 4, -Math.PI / 4].forEach(rotation => {
            const xMark = BABYLON.MeshBuilder.CreateBox('xMark', {
                width: CONFIG.BOX_SIZE * 0.8,
                height: 0.05,
                depth: 0.05
            }, this.scene);
            xMark.position = new BABYLON.Vector3(0, 0, CONFIG.BOX_SIZE * 0.51);
            xMark.rotation.z = rotation;
            xMark.parent = boxMesh;
            xMark.material = xMaterial;
        });
    }
    
    // ========== GAME LOOP ==========
    
    update() {
        this.players.forEach((player, index) => {
            if (player.isAI) {
                this.updateAI(player);
            } else {
                this.updatePlayerInput(player, index);
            }
            this.updatePlayerPhysics(player);
            this.updatePlayerSprite(player);
        });
        
        this.boxes.forEach(box => this.updateBox(box));
        this.checkCollisions();
    }
    
    // ========== PLAYER INPUT ==========
    
    updatePlayerInput(player, playerIndex) {
        if (player.isHit) return;
        
        player.direction.x = 0;
        const controls = playerIndex === 0 ? CONTROLS.player1 : CONTROLS.player2;
        
        // Movement
        if (this.keys[controls.left]) player.direction.x = -1;
        if (this.keys[controls.right]) player.direction.x = 1;
        
        // Jump
        if (this.keys[controls.jump] && player.onGround) {
            player.velocity.y = CONFIG.JUMP_FORCE;
            player.onGround = false;
        }
        
        // Drop down
        player.wantsDropDown = this.keys[controls.drop];
        
        // Pickup
        if (this.keys[controls.pickup] && !player.holdingBox) {
            this.tryPickupBox(player);
        }
        
        // Throw
        if (this.keys[controls.throw] && player.holdingBox) {
            this.throwBox(player);
        }
    }
    
    // ========== AI ==========
    
    updateAI(player) {
        if (player.isHit) return;
        
        this.aiCounter++;
        const opponent = this.players[1];
        
        if (this.aiCounter % CONFIG.AI_DECISION_INTERVAL === 0) {
            this.makeAIDecision(player, opponent);
        }
        
        this.executeAIBehavior(player, opponent);
    }
    
    makeAIDecision(player, opponent) {
        if (!player.holdingBox) {
            player.aiState.targetBox = this.findNearestBox(player);
            player.aiState.wantsThrow = false;
        } else {
            const distToOpponent = Math.abs(opponent.position.x - player.position.x);
            const heightDiff = player.position.y - opponent.position.y;
            player.aiState.wantsThrow = distToOpponent < 6 && heightDiff > -2;
        }
    }
    
    findNearestBox(player) {
        let nearest = null;
        let minDist = Infinity;
        
        this.boxes.forEach(box => {
            if (!box.isHeld && !box.isProjectile) {
                const dist = BABYLON.Vector3.Distance(player.position, box.position);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = box;
                }
            }
        });
        
        return nearest;
    }
    
    executeAIBehavior(player, opponent) {
        player.direction.x = 0;
        player.wantsDropDown = false;
        
        if (!player.holdingBox && player.aiState.targetBox) {
            this.aiSeekBox(player);
        } else if (player.holdingBox) {
            this.aiAttackOpponent(player, opponent);
        }
    }
    
    aiSeekBox(player) {
        if (player.aiState.targetBox.isHeld || player.aiState.targetBox.isProjectile) {
            player.aiState.targetBox = null;
            return;
        }
        
        const dx = player.aiState.targetBox.position.x - player.position.x;
        const dy = player.aiState.targetBox.position.y - player.position.y;
        
        if (Math.abs(dx) > 0.2) {
            player.direction.x = dx > 0 ? 1 : -1;
        }
        
        if (dy > 1 && player.onGround && Math.random() > 0.5) {
            this.jump(player);
        }
        
        if (dy < -1 && player.onGround && Math.random() > 0.6) {
            player.wantsDropDown = true;
        }
        
        const dist = BABYLON.Vector3.Distance(player.position, player.aiState.targetBox.position);
        if (dist < CONFIG.PICKUP_DISTANCE * 2) {
            this.tryPickupBox(player);
        }
    }
    
    aiAttackOpponent(player, opponent) {
        const dx = opponent.position.x - player.position.x;
        const dy = opponent.position.y - player.position.y;
        
        if (player.aiState.wantsThrow) {
            if (Math.abs(dx) > 4) {
                player.direction.x = dx > 0 ? 1 : -1;
            } else if (Math.abs(dx) < 2) {
                player.direction.x = dx > 0 ? -1 : 1;
            } else {
                this.throwBox(player);
                player.aiState.wantsThrow = false;
            }
            
            if (dy < 0 && player.onGround && Math.random() > 0.6) {
                this.jump(player);
            }
        } else {
            const higherPlatforms = this.platforms.filter(p => p.height > player.position.y + 1);
            if (player.position.y < opponent.position.y + 2 && higherPlatforms.length > 0 && player.onGround) {
                this.jump(player);
            }
            
            if (Math.random() > 0.5) {
                player.direction.x = Math.random() > 0.5 ? 1 : -1;
            }
        }
    }
    
    jump(player) {
        player.velocity.y = CONFIG.JUMP_FORCE;
        player.onGround = false;
    }
    
    // ========== PHYSICS ==========
    
    updatePlayerPhysics(player) {
        if (player.isHit) {
            this.handleHitState(player);
            return;
        }
        
        this.applyMovement(player);
        this.applyGravity(player);
        this.updatePosition(player);
        this.checkPlatformCollisions(player);
        this.enforceBoundaries(player);
        this.checkFallOffScreen(player);
        this.updateMeshPositions(player);
    }
    
    handleHitState(player) {
        player.hitTimer++;
        if (player.hitTimer >= CONFIG.HIT_DURATION_FRAMES) {
            this.respawnPlayer(player);
        }
        player.mesh.position = player.position.clone();
    }
    
    applyMovement(player) {
        if (player.direction.x !== 0) {
            player.velocity.x = player.direction.x * CONFIG.PLAYER_SPEED;
        } else {
            player.velocity.x *= 0.95;
        }
    }
    
    applyGravity(player) {
        player.velocity.y -= CONFIG.GRAVITY;
    }
    
    updatePosition(player) {
        player.position.x += player.velocity.x;
        player.position.y += player.velocity.y;
    }
    
    checkPlatformCollisions(player) {
        player.onGround = false;
        if (player.dropDownCooldown > 0) player.dropDownCooldown--;
        
        for (let platform of this.platforms) {
            if (this.isPlayerOnPlatform(player, platform)) {
                if (player.wantsDropDown && player.dropDownCooldown === 0) {
                    this.dropThroughPlatform(player);
                    continue;
                }
                
                this.landOnPlatform(player, platform);
            }
        }
    }
    
    isPlayerOnPlatform(player, platform) {
        const platformTop = platform.height;
        const platformBottom = platform.height - CONFIG.PLATFORM_HEIGHT;
        const platformLeft = -CONFIG.PLATFORM_WIDTH / 2;
        const platformRight = CONFIG.PLATFORM_WIDTH / 2;
        
        return player.position.x > platformLeft && 
               player.position.x < platformRight &&
               player.position.y - CONFIG.PLAYER_HEIGHT * 0.5 <= platformTop &&
               player.position.y - CONFIG.PLAYER_HEIGHT * 0.5 > platformBottom &&
               player.velocity.y <= 0;
    }
    
    dropThroughPlatform(player) {
        player.dropDownCooldown = CONFIG.DROP_DOWN_COOLDOWN;
        player.position.y -= 0.3;
        player.onGround = false;
    }
    
    landOnPlatform(player, platform) {
        player.position.y = platform.height + CONFIG.PLAYER_HEIGHT * 0.5;
        player.velocity.y = 0;
        player.onGround = true;
    }
    
    enforceBoundaries(player) {
        const maxX = 6;
        player.position.x = Math.max(-maxX, Math.min(maxX, player.position.x));
    }
    
    checkFallOffScreen(player) {
        if (player.position.y < -1) {
            // Award point to opponent
            const playerIndex = this.players.indexOf(player);
            const opponentIndex = playerIndex === 0 ? 1 : 0;
            if (opponentIndex === 0) {
                this.scores.player1++;
            } else {
                this.scores.player2++;
            }
            this.updateScoreDisplay();
            
            // Respawn player
            this.respawnPlayer(player);
            if (player.holdingBox) {
                this.respawnBox(player.holdingBox);
                player.holdingBox = null;
            }
            
            // Check for win condition
            this.checkWinCondition();
        }
    }
    
    updateMeshPositions(player) {
        player.mesh.position = player.position.clone();
        
        if (player.holdingBox) {
            player.holdingBox.position = player.position.clone();
            player.holdingBox.position.y += CONFIG.PLAYER_HEIGHT + CONFIG.BOX_SIZE * 0.5;
            player.holdingBox.mesh.position = player.holdingBox.position;
        }
    }
    
    respawnPlayer(player) {
        const playerIndex = this.players.indexOf(player);
        const spawnX = playerIndex === 0 ? CONFIG.RESPAWN_POSITIONS.player1 : CONFIG.RESPAWN_POSITIONS.player2;
        player.position = new BABYLON.Vector3(spawnX, CONFIG.INITIAL_Y, 0);
        player.velocity = new BABYLON.Vector3(0, 0, 0);
        player.isHit = false;
        player.hitTimer = 0;
        
        if (player.isAI) {
            this.resetAIState(player);
        }
    }
    
    resetAIState(player) {
        player.aiState.targetBox = null;
        player.aiState.wantsThrow = false;
        player.aiState.throwTarget = null;
    }
    
    // ========== SPRITES ==========
    
    updatePlayerSprite(player) {
        if (player.isHit) {
            this.setHitAnimation(player);
            return;
        }
        
        const newAnimation = this.determineAnimation(player);
        const newDirection = this.determineDirection(player, newAnimation);
        
        if (newAnimation !== player.currentAnimation || newDirection !== player.facingDirection) {
            this.updateSpriteTexture(player, newAnimation, newDirection);
        }
    }
    
    setHitAnimation(player) {
        if (player.currentAnimation !== 'hit') {
            player.currentAnimation = 'hit';
            this.loadTexture(player, 'hit.gif');
        }
    }
    
    determineAnimation(player) {
        if (player.holdingBox && player.justThrew) {
            player.justThrew = false;
            return 'throw';
        }
        if (player.holdingBox) return 'pull';
        if (player.wantsDropDown || !player.onGround) return 'idle';
        if (Math.abs(player.velocity.x) > 0.01) return 'walk';
        return 'idle';
    }
    
    determineDirection(player, animation) {
        if (animation === 'walk') {
            return player.velocity.x > 0 ? 'east' : 'west';
        }
        return player.facingDirection;
    }
    
    updateSpriteTexture(player, animation, direction) {
        player.currentAnimation = animation;
        player.facingDirection = direction;
        
        const textureMap = {
            'hit': 'hit.gif',
            'walk': `walk_${direction}.gif`,
            'pull': 'pull.gif',
            'throw': 'throw.gif',
            'idle': 'idle.gif'
        };
        
        this.loadTexture(player, textureMap[animation]);
    }
    
    loadTexture(player, textureFile) {
        if (player.spriteMaterial.diffuseTexture) {
            player.spriteMaterial.diffuseTexture.dispose();
        }
        player.spriteMaterial.diffuseTexture = new BABYLON.Texture(textureFile, this.scene);
        player.spriteMaterial.diffuseTexture.hasAlpha = true;
    }
    
    // ========== BOXES ==========
    
    updateBox(box) {
        if (box.isHeld) return;
        
        if (box.isProjectile) {
            box.velocity.y -= CONFIG.GRAVITY;
            box.position.x += box.velocity.x;
            box.position.y += box.velocity.y;
            
            if (box.position.y < -2) {
                this.respawnBox(box);
            }
        }
        
        box.mesh.position = box.position.clone();
    }
    
    tryPickupBox(player) {
        if (player.holdingBox) return;
        
        const nearestBox = this.findPickupableBox(player);
        
        if (nearestBox) {
            nearestBox.isHeld = true;
            nearestBox.holder = player;
            nearestBox.velocity = new BABYLON.Vector3(0, 0, 0);
            player.holdingBox = nearestBox;
        }
    }
    
    findPickupableBox(player) {
        let nearestBox = null;
        let minDist = Infinity;
        
        this.boxes.forEach(box => {
            if (!box.isHeld && !box.isProjectile) {
                const dx = Math.abs(player.position.x - box.position.x);
                const dy = box.position.y - player.position.y;
                
                if (dx < CONFIG.PICKUP_DISTANCE * 2 && dy > -1.0 && dy < 10) {
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < minDist) {
                        minDist = dist;
                        nearestBox = box;
                    }
                }
            }
        });
        
        return nearestBox;
    }
    
    throwBox(player) {
        if (!player.holdingBox) return;
        
        const box = player.holdingBox;
        box.isHeld = false;
        box.isProjectile = true;
        box.thrower = player;
        box.holder = player;
        
        player.justThrew = true;
        
        const throwDirection = player.velocity.x !== 0 ? Math.sign(player.velocity.x) : 1;
        box.velocity = new BABYLON.Vector3(throwDirection * CONFIG.THROW_FORCE, CONFIG.THROW_FORCE * 0.5, 0);
        
        player.holdingBox = null;
    }
    
    respawnBox(box) {
        box.position = new BABYLON.Vector3(-4.5 + Math.random() * 9, 10.5, 0);
        box.velocity = new BABYLON.Vector3(0, 0, 0);
        box.isHeld = false;
        box.isProjectile = false;
        box.holder = null;
        box.thrower = null;
    }
    
    // ========== COLLISIONS ==========
    
    checkCollisions() {
        this.boxes.forEach(box => {
            if (box.isProjectile) {
                this.checkBoxPlayerCollisions(box);
            }
        });
    }
    
    checkBoxPlayerCollisions(box) {
        this.players.forEach((player, index) => {
            if (box.holder === player) {
                if (BABYLON.Vector3.Distance(box.position, player.position) > 1) {
                    box.holder = null;
                }
                return;
            }
            
            if (this.isHeadHit(box, player)) {
                this.handlePlayerHit(player, index, box.thrower);
                this.respawnBox(box);
            }
        });
    }
    
    isHeadHit(box, player) {
        const headPosition = player.position.y + CONFIG.PLAYER_HEIGHT * 0.6;
        const headRadius = CONFIG.PLAYER_SIZE * 0.5;
        const dx = box.position.x - player.position.x;
        const dy = box.position.y - headPosition;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        return dist < headRadius + CONFIG.BOX_SIZE * 0.5 && 
               box.position.y >= player.position.y + CONFIG.PLAYER_HEIGHT * 0.3;
    }
    
    // ========== SCORING & GAME END ==========
    
    handlePlayerHit(player, playerIndex, thrower) {
        if (thrower && thrower !== player) {
            this.updateScore(thrower);
        }
        
        player.isHit = true;
        player.hitTimer = 0;
        player.velocity = new BABYLON.Vector3(0, 0, 0);
        
        if (player.holdingBox) {
            this.respawnBox(player.holdingBox);
            player.holdingBox = null;
        }
        
        if (player.isAI) {
            this.resetAIState(player);
        }
        
        this.checkWinCondition();
    }
    
    updateScore(thrower) {
        const throwerIndex = this.players.indexOf(thrower);
        if (throwerIndex === 0) {
            this.scores.player1++;
        } else if (throwerIndex === 1) {
            this.scores.player2++;
        }
        this.updateScoreDisplay();
    }
    
    updateScoreDisplay() {
        const player1Label = this.gameMode === 'single' ? 'PC' : 'Player 1';
        document.getElementById('player1Score').textContent = `${player1Label}: ${this.scores.player1}`;
        document.getElementById('player2Score').textContent = `Player 2: ${this.scores.player2}`;
    }
    
    checkWinCondition() {
        let winner = null;
        if (this.scores.player1 >= CONFIG.WIN_SCORE) {
            winner = this.gameMode === 'single' ? 'PC' : 'Player 1';
        } else if (this.scores.player2 >= CONFIG.WIN_SCORE) {
            winner = 'Player 2';
        }
        
        if (winner) {
            this.endGame(winner);
        }
    }
    
    endGame(winner) {
        this.engine.stopRenderLoop();
        this.showGameOverScreen(winner);
    }
    
    showGameOverScreen(winner) {
        const gameOverDiv = this.createGameOverDiv();
        const winnerText = this.createWinnerText(winner);
        const buttonContainer = this.createGameOverButtons(gameOverDiv);
        
        gameOverDiv.appendChild(winnerText);
        gameOverDiv.appendChild(buttonContainer);
        document.body.appendChild(gameOverDiv);
    }
    
    createGameOverDiv() {
        const div = document.createElement('div');
        Object.assign(div.style, {
            position: 'fixed',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: '1000'
        });
        return div;
    }
    
    createWinnerText(winner) {
        const h1 = document.createElement('h1');
        h1.textContent = `${winner} Wins!`;
        Object.assign(h1.style, {
            color: 'white',
            fontSize: '60px',
            marginBottom: '40px'
        });
        return h1;
    }
    
    createGameOverButtons(gameOverDiv) {
        const container = document.createElement('div');
        Object.assign(container.style, {
            display: 'flex',
            gap: '20px'
        });
        
        const createButton = (text, mode) => {
            const btn = document.createElement('button');
            btn.textContent = text;
            Object.assign(btn.style, {
                padding: '15px 30px',
                fontSize: '20px',
                cursor: 'pointer'
            });
            btn.onclick = () => {
                document.body.removeChild(gameOverDiv);
                this.resetGame(mode);
            };
            return btn;
        };
        
        container.appendChild(createButton('Single Player', 'single'));
        container.appendChild(createButton('Two Players', 'two'));
        return container;
    }
    
    resetGame(mode) {
        if (this.scene) {
            this.scene.dispose();
        }
        
        this.players = [];
        this.boxes = [];
        this.platforms = [];
        this.scores = { player1: 0, player2: 0 };
        this.aiCounter = 0;
        
        this.startGame(mode);
    }
}

// Initialize game when page loads
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
