# Coy Discover

A standalone, mobile-first prototype for Part B of the Coy SDE internship assignment. Discover opens first. Home is an intentionally empty placeholder. The app assumes one demo user.

![Coy Discover showing Mira’s profile card with Pass and Like buttons](docs/discover.jpg)

## Run locally

Use Node.js 22.13 or newer (Node 24 recommended) and npm. From this directory:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` and then `npm start`. Run `npm test` for the database regression suite.

## Try the demo

On a fresh database, like Mira to see the mutual-match dialog. Choose **View matches**, then reload to confirm she is still listed under Matches. Like Kabir for a one-sided like, or pass on a profile. Return to Discover to see that swiped profiles stay out of the feed. Use the buttons or drag a card horizontally. After 30 decisions the deck shows its empty state.

## Implementation

The React components live in client/App.jsx. Vite builds the browser app. The Node.js entry point, server.js, defines the three Express API routes and serves the frontend on the same port. The swipe and match rules live in lib/store.js. The server seeds incoming likes once per unique pair. SQLite stores directed swipes and derives matches by joining reciprocal likes. A unique actor/target key and a write transaction protect the first decision when requests overlap. These demo fixtures are public source code, while the live API returns only displayable profile data. The client receives no incoming-like markers.

| Endpoint | Contract |
| --- | --- |
| GET /feed | Array of unswiped profiles with id, name, age, city, photo, bio, interests. |
| POST /swipe | JSON body with profileId (number) and choice (like or pass). Returns createdMatch (boolean). An identical retry returns false. A conflicting decision returns HTTP 409. |
| GET /matches | Mutual matches, most recently formed first. |

Database files are created automatically under `data/` and excluded from Git. Set `COY_DB` to a different database path for a fresh deck. The server needs writable persistent storage. All visitors to a running instance share the same demo user.

All names, ages, interests and bios are fictional. Images are local demo placeholders sourced from [Random User portraits](https://randomuser.me/), with fictional identities assigned for this exercise. The project does not use Coy accounts, phone numbers or its production API.
