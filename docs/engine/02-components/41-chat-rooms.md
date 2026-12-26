# Chat rooms

Every table has its chat: what a seated player writes, everybody at the table reads. A game may say more: when a player may write at the table, and the private rooms some players read, such as the Werewolves' at night or the room of the dead. The engine says who may do what; the platform sends the messages and draws the tabs.

## In the engine

`chat` of the game's definition gives, for a state and a player, a `ChatAccess`:

```ts
chat: (state, playerId) => ({
  table: alive && byDay, // may write in the table's chat now (everybody reads it)
  rooms: [{ key: "wolves", write: wolvesStep }, { key: "dead", write: true }], // the rooms they read, and whether they may write there now
})
```

- A room's key is the same for every table of the game: lowercase letters, digits and dashes (`chatAccessOf` leaves out a key a channel cannot hold, and a key named twice).
- A player reads a room whatever `write` says. A room they no longer read is closed to them.
- It is read from the state alone, as the view is: what a room reveals is what the state already lets the player know (who the other Werewolves are).
- Without `chat`, every seated player writes at the table at any time, and there is no room. Core reads it through `chatAccessOf()`, never directly.

## On the platform

- `POST /api/<slug>/games/<code>/chat` sends a message to the table, or with `room` to a room; the server asks `chat` of the state as it is now, and refuses with 403 `CHAT_CLOSED` what the game does not let the player write. A reaction goes to the table, under the same rule.
- `GET` of the same address says what the player may do now, with the name of the channel of each room they read. The chat asks again at each move of the table.
- A room is a Realtime channel of its own, private as the table's: only the server writes to it (migration 0038). Its name holds a code that the server makes from its secret key (`roomChannel` of `@pbgo/core/server/chat-rooms`), so a browser learns it only once the game lets the player read the room.
- Nothing is stored: a player who comes into a room reads what is written from then on.
- The chat shows a tab for the table and one for each room the player reads, named by the binding's `CHAT_ROOMS` (a game with rooms names them all), and greys its field, with "Silence for now…", where the player may not write.

The Werewolves of Miller's Hollow is the first game with rooms: the Werewolves', the Sisters', the Brothers' and the dead's, and the table's chat for the living by day.
