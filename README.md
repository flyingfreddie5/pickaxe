# ⛏ PICKAXE

A 90s arcade-style frontend for ORE mining on Solana.

---

## Project Structure

```
pickaxe/
├── index.html        ← main entry point
├── css/
│   └── style.css     ← all styles
├── js/
│   ├── char.js       ← character generation (deterministic from name)
│   ├── draw.js       ← all canvas rendering
│   ├── game.js       ← game loop, state machine, throw mechanics
│   └── rpc.js        ← Solana RPC + Jupiter price data
└── assets/           ← images, sounds (future)
```

---

## Getting Started on GitHub (Step by Step)

**You only need to do this setup once.**

### Step 1 — Create a GitHub account
Go to [github.com](https://github.com) and sign up if you haven't already.

### Step 2 — Create a new repository
1. Click the **+** button in the top right → **New repository**
2. Name it `pickaxe`
3. Leave everything else as default
4. Click **Create repository**

### Step 3 — Install Git on your computer
Download from [git-scm.com](https://git-scm.com/downloads) and install.

### Step 4 — Open a terminal
- **Windows**: Search for "Command Prompt" or "Git Bash"
- **Mac**: Search for "Terminal"

### Step 5 — Set up git (one time only)
```bash
git config --global user.name "Your Name"
git config --global user.email "your@email.com"
```

### Step 6 — Push the project
Navigate to your pickaxe folder and run these commands one by one:

```bash
cd path/to/pickaxe
git init
git add .
git commit -m "initial pickaxe build"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/pickaxe.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

---

## Pushing Updates

Every time you get a new version from Claude, copy the files into your pickaxe folder, then run:

```bash
git add .
git commit -m "describe what changed"
git push
```

That's it — green square appears on your profile.

---

## RPC Setup (when you're ready)

The game works without this, but to get live ORE data:

1. Sign up free at [helius.dev](https://helius.dev)
2. Create an API key
3. Open `js/rpc.js`
4. Replace the `RPC_ENDPOINT` line with your Helius URL:
   ```js
   var RPC_ENDPOINT = 'https://mainnet.helius-rpc.com/?api-key=YOUR_KEY';
   ```

---

## ORE Protocol

- Mint: `oreoU2P8bN6jkk3jbaiVxYnG1dCXcYxwhwyK9jSybcp`
- Treasury: `45db2FSR4mcXdSVVZbKbwojU6uYDpMyhpEi7cC8nHaWG`
- GitHub: [regolith-labs/ore](https://github.com/regolith-labs/ore)
