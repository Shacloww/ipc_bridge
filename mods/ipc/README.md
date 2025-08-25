IPC folder for Squirrel <-> Node bridge (file-based).

Structure:
- mods/ipc/out  (Squirrel writes cmd-<id>.json here)
- mods/ipc/in   (Node writes resp-<id>.json here)

Usage:
1. Start the Node bridge:
   Start the Node bridge (recommended, from repo root so bridge uses `mods/ipc` next to the game):

   ./run-bridge.sh

   Or run directly from `node` folder (less recommended because working dir changes):

   cd node
   npm install (optional)
   npm start

2. From Squirrel, include `server/ipc_bridge.nut` and call `sendCommand(type, payload)` and then poll using `tryGetResponse(id)` or `pollResponses(callback)`.

Notes:
- The Node bridge uses atomic rename for writes; Squirrel uses best-effort atomic write if available.
- Keep the mods/ipc directory writable by the game process.
