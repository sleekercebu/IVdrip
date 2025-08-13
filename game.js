let player;
let cursors;
let background;
let doughnuts;
let traps;
let score = 0;
let scoreText;
let gameOver = false;
let gameSpeed;
const initialGameSpeed = 200;
const backgroundScrollSpeedFactor = 3 / 200;

const config = {
    type: Phaser.AUTO,
    width: 480,
    height: 640,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

function preload () {
    this.load.crossOrigin = 'anonymous';
    // Load the new image assets
    this.load.image('player', 'https://i.postimg.cc/XJyMsshm/DSC05459.jpg');
    this.load.image('doughnut', 'https://static.wikia.nocookie.net/the-snack-encyclopedia/images/9/9b/Donut.png');
    this.load.image('trap', 'https://i1.sndcdn.com/artworks-000379030026-xtojst-t500x500.jpg');

    // Background
    let bgGfx = this.make.graphics({x: 0, y: 0, add: false});
    bgGfx.fillStyle(0x000033); // Dark blue
    bgGfx.fillRect(0, 0, config.width, config.height);
    bgGfx.fillStyle(0xffffff);
    for (let i = 0; i < 100; i++) {
        bgGfx.fillCircle(Phaser.Math.Between(0, config.width), Phaser.Math.Between(0, config.height), Phaser.Math.Between(1, 3));
    }
    bgGfx.generateTexture('background', config.width, config.height);
    bgGfx.destroy();
}

function create () {
    background = this.add.tileSprite(0, 0, config.width, config.height, 'background').setOrigin(0, 0);

    player = this.physics.add.sprite(config.width / 2, config.height - 50, 'player');
    player.setCollideWorldBounds(true);
    player.setDisplaySize(64, 64);
    player.refreshBody();

    cursors = this.input.keyboard.createCursorKeys();

    doughnuts = this.physics.add.group();
    traps = this.physics.add.group();

    scoreText = this.add.text(16, 16, 'Score: 0', { fontSize: '32px', fill: '#FFF' });

    gameSpeed = initialGameSpeed;

    // Timed event to spawn doughnuts
    this.time.addEvent({
        delay: 1000,
        callback: () => {
            const x = Phaser.Math.Between(20, config.width - 20);
            const doughnut = doughnuts.create(x, -50, 'doughnut');
            doughnut.setDisplaySize(48, 48);
            doughnut.setVelocityY(gameSpeed);
            doughnut.setAngularVelocity(Phaser.Math.Between(-100, 100));
            doughnut.refreshBody();
        },
        loop: true
    });

    // Start the trap spawning chain
    this.time.addEvent({
        delay: 2500,
        callback: spawnTrap,
        callbackScope: this
    });

    this.physics.add.overlap(player, doughnuts, collectDoughnut, null, this);
    this.physics.add.overlap(player, traps, hitTrap, null, this);
}

function update () {
    if (gameOver) {
        return;
    }

    background.tilePositionY -= gameSpeed * backgroundScrollSpeedFactor;

    // Player movement
    if (cursors.left.isDown) {
        player.setVelocityX(-300);
    } else if (cursors.right.isDown) {
        player.setVelocityX(300);
    } else {
        player.setVelocityX(0);
    }

    // Clean up off-screen objects
    doughnuts.getChildren().forEach(function(doughnut) {
        if (doughnut.y > config.height + 50) {
            score -= 5;
            scoreText.setText('Score: ' + score);

            let missedText = this.add.text(config.width / 2, config.height / 2, 'Alex missed a doughnut!', { fontSize: '24px', fill: '#ff0000', backgroundColor: 'rgba(255, 255, 255, 0.7)' }).setOrigin(0.5);

            this.tweens.add({
                targets: missedText,
                alpha: 0,
                duration: 1500,
                ease: 'Power2',
                onComplete: () => {
                    missedText.destroy();
                }
            });

            doughnut.destroy();
        }
    }, this);

    traps.getChildren().forEach(trap => {
        if (trap.y > config.height + 50) {
            trap.destroy();
        }
    });
}

function collectDoughnut(player, doughnut) {
    doughnut.destroy();
    score += 10;
    scoreText.setText('Score: ' + score);

    // Increase game speed every 50 points
    if (score > 0 && score % 50 === 0) {
        gameSpeed += 20;
    }
}

function spawnTrap() {
    if (gameOver) { return; } // Stop spawning traps when game is over

    const x = Phaser.Math.Between(20, config.width - 20);
    const trap = traps.create(x, -50, 'trap');
    trap.setDisplaySize(48, 48);
    trap.setVelocityY(gameSpeed);
    trap.refreshBody();

    // The higher the score, the shorter the delay, capped at 500ms
    const nextDelay = Math.max(500, 2500 - (score * 2));

    this.time.addEvent({
        delay: nextDelay,
        callback: spawnTrap,
        callbackScope: this
    });
}

function hitTrap(player, trap) {
    this.physics.pause();
    player.setTint(0xff0000);
    gameOver = true;
}
