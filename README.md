# ThrowBoxesGame

A competitive 2D platform fighting game built with Babylon.js where players battle by throwing boxes at each other's heads!

## About

This game was created by writing prompts to Copilot using Claude Sonnet 4.5.
Sprites were created using www.pixellab.ai

## Game Modes

- **Single Player**: Battle against an AI opponent (labeled as "PC")
- **Two Players**: Face off against a friend locally

## How to Play

### Objective

Be the first to score **10 points** by hitting your opponent in the head with boxes!

### Controls

#### Player 1 (Left Side)
- **A/D**: Move left/right
- **W**: Jump
- **S**: Drop down through platforms
- **E**: Pick up box
- **Q**: Throw box

#### Player 2 (Right Side) - Numpad Controls
- **4/6**: Move left/right
- **8**: Jump
- **2**: Drop down through platforms
- **0**: Pick up box
- **5**: Throw box

### Game Rules

1. **Scoring**: Hit your opponent in the head with a thrown box to score 1 point
2. **Win Condition**: First player to reach 10 points wins the match
3. **Boxes**: 4 boxes spawn at the top of the arena - pick them up and throw them strategically
4. **Platforms**: Use 5 different platform levels to gain tactical advantage
5. **Drop-Down**: Press down while on a platform to fall through to lower levels
6. **Respawn**: When hit, players are knocked out for 1 second before respawning at their starting position
7. **Box Respawn**: Thrown boxes that fall off the screen or hit a player will respawn at the top

### Tips & Strategy

- **Height Advantage**: Being on a higher platform makes it easier to hit opponents below
- **Timing**: Wait for the right moment to throw - don't waste your box!
- **Positioning**: Use platforms to dodge incoming boxes
- **Quick Drop**: Use the drop-down feature to escape dangerous situations or reach boxes faster
- **Box Control**: Keep track of where boxes are and try to control more boxes than your opponent

## Technical Details

- **Engine**: Babylon.js v8.37.0
- **View**: Orthographic 2D camera
- **Physics**: Custom gravity and collision detection system
- **AI**: Decision-making system that seeks boxes and strategically throws at opponents

## Getting Started

Simply open `index.html` in a modern web browser to start playing!

---

Enjoy the game and may the best box-thrower win! 🎮📦
