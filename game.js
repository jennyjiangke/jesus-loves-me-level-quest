// ============================================
// Jesus Loves Me: Level Quest - Game Logic
// ============================================

// Get canvas and context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const confettiCanvas = document.getElementById('confettiCanvas');
const confettiCtx = confettiCanvas.getContext('2d');

// Set canvas dimensions
canvas.width = 600;
canvas.height = 500;
confettiCanvas.width = window.innerWidth;
confettiCanvas.height = window.innerHeight;

// ============================================
// Game State
// ============================================
let gameState = 'start'; // 'start', 'playing', 'levelComplete', 'gameOver', 'victory'
let currentLevel = 1;
let score = 0;
let heartsCollected = 0;
let comboCount = 0;
let timeRemaining = 60;
let gameTimer = null;

// ============================================
// Level Configuration (Data-Driven)
// ============================================
const levels = [
    {
        name: 'LOVE',
        goal: 10,
        heartRate: 0.9,      // 90% hearts
        bombRate: 0.1,       // 10% bombs
        fallSpeed: 2,
        spawnRate: 0.015,    // Object spawn probability per frame
        hasTimer: false
    },
    {
        name: 'TRUST',
        goal: 15,
        heartRate: 0.8,      // 80% hearts
        bombRate: 0.2,       // 20% bombs
        fallSpeed: 3,
        spawnRate: 0.018,    // Slightly higher spawn rate
        hasTimer: true,
        timeLimit: 60
    },
    {
        name: 'SHINE',
        goal: 20,
        heartRate: 0.75,     // 75% hearts
        bombRate: 0.25,      // 25% bombs
        fallSpeed: 4,
        spawnRate: 0.020,    // Higher spawn rate
        hasTimer: false
    },
    {
        name: 'COURAGE',
        goal: 22,
        heartRate: 0.7,      // 70% hearts
        bombRate: 0.3,       // 30% bombs
        fallSpeed: 5,
        spawnRate: 0.025,    // Increased spawn rate
        hasTimer: true,
        timeLimit: 45
    },
    {
        name: 'JOY',
        goal: 25,
        heartRate: 0.65,     // 65% hearts
        bombRate: 0.35,      // 35% bombs
        fallSpeed: 6,
        spawnRate: 0.030,    // Highest spawn rate
        hasTimer: true,
        timeLimit: 35
    }
];

// ============================================
// Player Object
// ============================================
const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 50,
    width: 50,
    height: 50,
    speed: 5,
    color: '#667eea'
};

// ============================================
// Falling Objects
// ============================================
let fallingObjects = [];
let explosionParticles = [];
let confettiParticles = [];

// ============================================
// Keyboard State
// ============================================
const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    a: false,
    d: false,
    w: false,
    s: false
};

// ============================================
// Touch State
// ============================================
let touchStartX = 0;
let touchStartY = 0;
let isTouching = false;

// ============================================
// Screen Elements
// ============================================
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const levelCompleteScreen = document.getElementById('levelCompleteScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const victoryScreen = document.getElementById('victoryScreen');
const messageDisplay = document.getElementById('messageDisplay');

// ============================================
// Initialize Game
// ============================================
function initGame() {
    currentLevel = 1;
    score = 0;
    heartsCollected = 0;
    comboCount = 0;
    fallingObjects = [];
    explosionParticles = [];
    confettiParticles = [];
    
    player.x = canvas.width / 2 - 25;
    
    updateUI();
    showScreen('game');
    startLevel();
}

// ============================================
// Start Level
// ============================================
function startLevel() {
    const level = levels[currentLevel - 1];
    gameState = 'playing';
    heartsCollected = 0;
    comboCount = 0;
    fallingObjects = [];
    explosionParticles = [];
    
    // Reset timer if level has one
    if (level.hasTimer) {
        timeRemaining = level.timeLimit;
        document.getElementById('timerContainer').classList.remove('hidden');
        startTimer();
    } else {
        document.getElementById('timerContainer').classList.add('hidden');
        if (gameTimer) {
            clearInterval(gameTimer);
            gameTimer = null;
        }
    }
    
    updateUI();
    gameLoop();
}

// ============================================
// Timer for Timed Levels
// ============================================
function startTimer() {
    if (gameTimer) clearInterval(gameTimer);
    
    gameTimer = setInterval(() => {
        timeRemaining--;
        document.getElementById('timerDisplay').textContent = timeRemaining;
        
        if (timeRemaining <= 0) {
            clearInterval(gameTimer);
            gameTimer = null;
            // Time's up - fail level immediately
            gameState = 'gameOver';
            showExplosion(canvas.width / 2, canvas.height / 2);
            setTimeout(() => {
                showScreen('gameOver');
            }, 250);
        }
    }, 1000);
}

// ============================================
// Create Falling Object
// ============================================
function createFallingObject() {
    const level = levels[currentLevel - 1];
    const rand = Math.random();
    
    // Determine if it's a heart or bomb based on rates
    const isHeart = rand < level.heartRate;
    
    const object = {
        x: Math.random() * (canvas.width - 40),
        y: -40,
        width: 40,
        height: 40,
        type: isHeart ? 'heart' : 'bomb',
        speed: level.fallSpeed,
        acceleration: 0.03
    };
    
    fallingObjects.push(object);
}

// ============================================
// Update Player
// ============================================
function updatePlayer() {
    // Horizontal movement
    if (keys.left || keys.a) {
        player.x -= player.speed;
        if (player.x < 0) player.x = 0;
    }
    
    if (keys.right || keys.d) {
        player.x += player.speed;
        if (player.x + player.width > canvas.width) {
            player.x = canvas.width - player.width;
        }
    }
    
    // Vertical movement (for mobile touch control)
    if (keys.up || keys.w) {
        player.y -= player.speed;
        if (player.y < 0) player.y = 0;
    }
    
    if (keys.down || keys.s) {
        player.y += player.speed;
        if (player.y + player.height > canvas.height) {
            player.y = canvas.height - player.height;
        }
    }
}

// ============================================
// Update Falling Objects
// ============================================
function updateFallingObjects() {
    for (let i = fallingObjects.length - 1; i >= 0; i--) {
        const obj = fallingObjects[i];
        
        // Accelerate
        obj.speed += obj.acceleration;
        if (obj.speed > 12) obj.speed = 12;
        
        // Move down
        obj.y += obj.speed;
        
        // Check collision with player
        if (checkCollision(player, obj)) {
            if (obj.type === 'heart') {
                // Collect heart
                fallingObjects.splice(i, 1);
                heartsCollected++;
                comboCount++;
                score += 10;
                
                // Combo bonus for Level 3
                if (currentLevel === 3 && comboCount % 5 === 0) {
                    score += 2;
                    showMessage('Combo! +2 bonus!', '#f39c12');
                } else {
                    showMessage('Jesus loves me!', '#2ecc71');
                }
                
                updateUI();
                
                // Check if level goal reached
                if (heartsCollected >= levels[currentLevel - 1].goal) {
                    completeLevel();
                    return;
                }
            } else if (obj.type === 'bomb') {
                // Hit bomb - explode immediately!
                showExplosion(obj.x + obj.width / 2, obj.y + obj.height / 2);
                fallingObjects.splice(i, 1);
                gameState = 'gameOver';
                
                // Stop timer if running
                if (gameTimer) {
                    clearInterval(gameTimer);
                    gameTimer = null;
                }
                
                // Show fail screen after very short explosion (200-300ms)
                setTimeout(() => {
                    showScreen('gameOver');
                }, 250);
                return;
            }
        }
        
        // Remove if off screen
        if (obj.y > canvas.height) {
            if (obj.type === 'heart') {
                // Reset combo if heart is missed
                comboCount = 0;
            }
            fallingObjects.splice(i, 1);
        }
    }
}

// ============================================
// Update Explosion Particles
// ============================================
function updateExplosionParticles() {
    for (let i = explosionParticles.length - 1; i >= 0; i--) {
        const particle = explosionParticles[i];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.2; // gravity
        particle.life--;
        particle.alpha -= 0.05; // Faster fade for shorter explosion
        
        if (particle.life <= 0 || particle.alpha <= 0) {
            explosionParticles.splice(i, 1);
        }
    }
}

// ============================================
// Update Confetti Particles
// ============================================
function updateConfettiParticles() {
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const particle = confettiParticles[i];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.1; // gravity
        particle.rotation += particle.rotationSpeed;
        particle.life--;
        
        if (particle.life <= 0 || particle.y > confettiCanvas.height) {
            confettiParticles.splice(i, 1);
        }
    }
}

// ============================================
// Collision Detection
// ============================================
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// ============================================
// Show Explosion (Short Duration)
// ============================================
function showExplosion(x = canvas.width / 2, y = canvas.height / 2) {
    // Create explosion particles (shorter life for faster effect)
    for (let i = 0; i < 30; i++) {
        explosionParticles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 15,  // Shorter life for faster explosion
            alpha: 1,
            color: ['#e74c3c', '#f39c12', '#e67e22'][Math.floor(Math.random() * 3)]
        });
    }
}

// ============================================
// Show Confetti
// ============================================
function showConfetti() {
    const colors = ['#667eea', '#764ba2', '#f39c12', '#2ecc71', '#e74c3c', '#3498db'];
    
    for (let i = 0; i < 100; i++) {
        confettiParticles.push({
            x: Math.random() * confettiCanvas.width,
            y: -10,
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 3 + 2,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.2,
            life: 200,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 8 + 4
        });
    }
}

// ============================================
// Show Message
// ============================================
function showMessage(text, color = '#667eea') {
    messageDisplay.textContent = text;
    messageDisplay.style.color = color;
    messageDisplay.classList.add('show');
    
    setTimeout(() => {
        messageDisplay.classList.remove('show');
    }, 1500);
}

// ============================================
// Complete Level
// ============================================
function completeLevel() {
    gameState = 'levelComplete';
    if (gameTimer) {
        clearInterval(gameTimer);
        gameTimer = null;
    }
    
    const level = levels[currentLevel - 1];
    let message = '';
    
    // Level-specific completion messages
    if (currentLevel === 1) {
        message = 'Jesus loves me!';
    } else if (currentLevel === 2) {
        message = 'I can trust Jesus.';
    } else if (currentLevel === 3) {
        message = 'I will shine for Jesus!';
    } else if (currentLevel === 4) {
        message = 'I have courage in Jesus!';
    } else if (currentLevel === 5) {
        message = 'Jesus loves me — I will shine!';
    }
    
    document.getElementById('levelCompleteMessage').textContent = message;
    
    // Check if all levels completed
    if (currentLevel < levels.length) {
        showScreen('levelComplete');
    } else {
        // Victory! All 5 levels completed
        showConfetti();
        setTimeout(() => {
            showScreen('victory');
        }, 500);
    }
}

// ============================================
// Next Level
// ============================================
function nextLevel() {
    currentLevel++;
    showScreen('game');
    startLevel();
}

// ============================================
// Retry Level
// ============================================
function retryLevel() {
    showScreen('game');
    startLevel();
}

// ============================================
// Draw Player
// ============================================
function drawPlayer() {
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    // Draw simple face
    ctx.fillStyle = 'white';
    ctx.fillRect(player.x + 10, player.y + 10, 10, 10);
    ctx.fillRect(player.x + 30, player.y + 10, 10, 10);
    ctx.fillRect(player.x + 15, player.y + 25, 20, 5);
}

// ============================================
// Draw Falling Objects
// ============================================
function drawFallingObjects() {
    fallingObjects.forEach(obj => {
        if (obj.type === 'heart') {
            // Draw green heart
            drawHeart(obj.x + obj.width / 2, obj.y + obj.height / 2, obj.width / 2, '#2ecc71');
        } else if (obj.type === 'bomb') {
            // Draw red bomb
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(obj.x + obj.width / 2, obj.y + obj.height / 2, obj.width / 2, 0, Math.PI * 2);
            ctx.fill();
            
            // Draw fuse
            ctx.fillStyle = '#34495e';
            ctx.fillRect(obj.x + obj.width / 2 - 2, obj.y - 5, 4, 8);
            
            // Draw spark
            ctx.fillStyle = '#f39c12';
            ctx.fillRect(obj.x + obj.width / 2 - 1, obj.y - 8, 2, 3);
        }
    });
}

// ============================================
// Draw Heart Shape
// ============================================
function drawHeart(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + size / 4);
    ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + size / 4);
    ctx.bezierCurveTo(x - size / 2, y + size / 2, x, y + size * 0.75, x, y + size);
    ctx.bezierCurveTo(x, y + size * 0.75, x + size / 2, y + size / 2, x + size / 2, y + size / 4);
    ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + size / 4);
    ctx.fill();
}

// ============================================
// Draw Explosion Particles
// ============================================
function drawExplosionParticles() {
    explosionParticles.forEach(particle => {
        ctx.globalAlpha = particle.alpha;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// ============================================
// Draw Confetti Particles
// ============================================
function drawConfettiParticles() {
    confettiParticles.forEach(particle => {
        confettiCtx.save();
        confettiCtx.translate(particle.x, particle.y);
        confettiCtx.rotate(particle.rotation);
        confettiCtx.fillStyle = particle.color;
        confettiCtx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
        confettiCtx.restore();
    });
}

// ============================================
// Clear Canvas
// ============================================
function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// ============================================
// Update UI
// ============================================
function updateUI() {
    const level = levels[currentLevel - 1];
    document.getElementById('levelDisplay').textContent = currentLevel;
    document.getElementById('levelName').textContent = level.name;
    document.getElementById('scoreDisplay').textContent = score;
    document.getElementById('goalDisplay').textContent = `${heartsCollected}/${level.goal}`;
}

// ============================================
// Show Screen
// ============================================
function showScreen(screenName) {
    startScreen.classList.add('hidden');
    gameScreen.classList.add('hidden');
    levelCompleteScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    victoryScreen.classList.add('hidden');
    
    switch(screenName) {
        case 'start':
            startScreen.classList.remove('hidden');
            break;
        case 'game':
            gameScreen.classList.remove('hidden');
            break;
        case 'levelComplete':
            levelCompleteScreen.classList.remove('hidden');
            break;
        case 'gameOver':
            gameOverScreen.classList.remove('hidden');
            break;
        case 'victory':
            victoryScreen.classList.remove('hidden');
            break;
    }
}

// ============================================
// Game Loop
// ============================================
function gameLoop() {
    if (gameState !== 'playing') {
        return;
    }
    
    clearCanvas();
    
    updatePlayer();
    updateFallingObjects();
    updateExplosionParticles();
    updateConfettiParticles();
    
    // Randomly create falling objects (using level-specific spawn rate)
    const level = levels[currentLevel - 1];
    if (Math.random() < level.spawnRate) {
        createFallingObject();
    }
    
    // Draw everything
    drawPlayer();
    drawFallingObjects();
    drawExplosionParticles();
    drawConfettiParticles();
    
    requestAnimationFrame(gameLoop);
}

// ============================================
// Keyboard Events
// ============================================
document.addEventListener('keydown', (e) => {
    switch(e.key) {
        case 'ArrowLeft':
            keys.left = true;
            e.preventDefault();
            break;
        case 'ArrowRight':
            keys.right = true;
            e.preventDefault();
            break;
        case 'ArrowUp':
            keys.up = true;
            e.preventDefault();
            break;
        case 'ArrowDown':
            keys.down = true;
            e.preventDefault();
            break;
        case 'a':
        case 'A':
            keys.a = true;
            e.preventDefault();
            break;
        case 'd':
        case 'D':
            keys.d = true;
            e.preventDefault();
            break;
        case 'w':
        case 'W':
            keys.w = true;
            e.preventDefault();
            break;
        case 's':
        case 'S':
            keys.s = true;
            e.preventDefault();
            break;
    }
});

document.addEventListener('keyup', (e) => {
    switch(e.key) {
        case 'ArrowLeft':
            keys.left = false;
            break;
        case 'ArrowRight':
            keys.right = false;
            break;
        case 'ArrowUp':
            keys.up = false;
            break;
        case 'ArrowDown':
            keys.down = false;
            break;
        case 'a':
        case 'A':
            keys.a = false;
            break;
        case 'd':
        case 'D':
            keys.d = false;
            break;
        case 'w':
        case 'W':
            keys.w = false;
            break;
        case 's':
        case 'S':
            keys.s = false;
            break;
    }
});

// ============================================
// Touch Events (Mobile Support)
// ============================================
function setupTouchControls() {
    // Touch start on canvas
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        touchStartX = touch.clientX - rect.left;
        touchStartY = touch.clientY - rect.top;
        isTouching = true;
    }, { passive: false });

    // Touch move on canvas (swipe control)
    canvas.addEventListener('touchmove', (e) => {
        if (!isTouching) return;
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const touchX = touch.clientX - rect.left;
        const touchY = touch.clientY - rect.top;
        
        const deltaX = touchX - touchStartX;
        const deltaY = touchY - touchStartY;
        const threshold = 10; // Minimum movement to trigger
        
        // Reset keys
        keys.left = false;
        keys.right = false;
        keys.up = false;
        keys.down = false;
        
        // Determine direction based on larger movement
        if (Math.abs(deltaX) > threshold || Math.abs(deltaY) > threshold) {
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                // Horizontal movement
                if (deltaX > 0) {
                    keys.right = true;
                } else {
                    keys.left = true;
                }
            } else {
                // Vertical movement
                if (deltaY > 0) {
                    keys.down = true;
                } else {
                    keys.up = true;
                }
            }
        }
    }, { passive: false });

    // Touch end
    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        isTouching = false;
        keys.left = false;
        keys.right = false;
        keys.up = false;
        keys.down = false;
    }, { passive: false });

    canvas.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        isTouching = false;
        keys.left = false;
        keys.right = false;
        keys.up = false;
        keys.down = false;
    }, { passive: false });

    // Virtual D-pad buttons
    const dpadButtons = document.querySelectorAll('.dpad-btn[data-direction]');
    dpadButtons.forEach(btn => {
        const direction = btn.getAttribute('data-direction');
        
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            keys[direction] = true;
            btn.classList.add('active');
        }, { passive: false });

        btn.addEventListener('touchend', (e) => {
            e.preventDefault();
            keys[direction] = false;
            btn.classList.remove('active');
        }, { passive: false });

        btn.addEventListener('touchcancel', (e) => {
            e.preventDefault();
            keys[direction] = false;
            btn.classList.remove('active');
        }, { passive: false });

        // Also support mouse clicks for testing
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            keys[direction] = true;
            btn.classList.add('active');
        });

        btn.addEventListener('mouseup', (e) => {
            e.preventDefault();
            keys[direction] = false;
            btn.classList.remove('active');
        });

        btn.addEventListener('mouseleave', (e) => {
            e.preventDefault();
            keys[direction] = false;
            btn.classList.remove('active');
        });
    });
}

// ============================================
// Button Events
// ============================================
document.getElementById('playBtn').addEventListener('click', initGame);
document.getElementById('nextLevelBtn').addEventListener('click', nextLevel);
document.getElementById('retryBtn').addEventListener('click', retryLevel);
document.getElementById('restartGameBtn').addEventListener('click', () => {
    confettiParticles = [];
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    initGame();
});

// Initialize touch controls
setupTouchControls();

// ============================================
// Confetti Animation Loop
// ============================================
function confettiLoop() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    updateConfettiParticles();
    drawConfettiParticles();
    requestAnimationFrame(confettiLoop);
}

// Start confetti loop
confettiLoop();

// ============================================
// Window Resize Handler
// ============================================
window.addEventListener('resize', () => {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
});
