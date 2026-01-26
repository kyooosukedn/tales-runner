# TalesRunner Web Clone

A web-based 3D racing game inspired by [Tales Runner](https://talesrunner.fandom.com/wiki/About_Tales_Runner). Race through fairy tale worlds, master the dash and fury systems, and compete with friends - all in your browser!

## Play Now
🎮 **[Play the Game](https://yourusername.github.io/talesrunner)** (coming soon)

## Features
- 🏃 Athletic racing with dash and fury mechanics
- 👥 P2P multiplayer (no server needed)
- 🎭 Multiple characters with unique stats
- 🗺️ Fairy tale themed tracks
- 💊 Power-up items during races
- 🏆 Time trials and competitive racing

## Quick Start

### Prerequisites
- Node.js 18+
- npm or pnpm

### Installation
```bash
# Clone the repo
git clone https://github.com/yourusername/talesrunner.git
cd talesrunner

# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:5173 in your browser.

### Controls
| Key | Action |
|-----|--------|
| W / ↑ | Move forward |
| A / ← | Turn left |
| D / → | Turn right |
| S / ↓ | Slow down |
| SHIFT | Dash (hold) |
| SPACE | Jump |
| E | Use item |
| SHIFT + E | Activate Fury (when ready) |

## Multiplayer
1. One player clicks "Host Game" and shares the room code
2. Other players click "Join Game" and enter the code
3. Race!

No server setup required - uses WebRTC peer-to-peer connections.

## Tech Stack
- [Three.js](https://threejs.org/) - 3D rendering
- [Rapier](https://rapier.rs/) - Physics engine
- [PeerJS](https://peerjs.com/) - P2P networking
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [Vite](https://vitejs.dev/) - Build tool

## Project Structure
```
src/
├── main.ts              # Entry point
├── game/                # Core game logic
├── entities/            # Characters, tracks, obstacles
├── systems/             # Dash, fury, items, stats
├── network/             # P2P multiplayer
├── ui/                  # HUD and menus
└── utils/               # Helpers and constants
```

## Contributing
This is an open source fan project. Contributions welcome!

1. Fork the repo
2. Create a feature branch
3. Make your changes
4. Submit a PR

See `docs/BACKLOG.md` for things that need work.

## Documentation
- [Product Requirements](docs/PRD.md)
- [Game Design Document](docs/GDD.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [Backlog & Progress](docs/BACKLOG.md)

## Credits
- Inspired by Tales Runner by Rhaon Entertainment
- This is a fan project for educational purposes
- Not affiliated with or endorsed by Rhaon Entertainment

## License
MIT License - See LICENSE file
