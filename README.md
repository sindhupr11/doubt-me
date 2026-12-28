# Doubt Me

A doubt board for webinars and workshops, where attendees can ask anonymously and answer each other.

Ok, story time. I like teaching people stuff, but whenever I run a webinar or workshop, people hold back on their doubts. So I'm building this for my next one: you can ask anything without your name on it.

And if you know the answer to someone else's doubt, you can jump in and explain it.

The name is a work in progress, if that wasn't obvious. I also need ideas, so if you have a cool one, open an issue. Help.

## What it does

- Anyone can post a doubt, with an image if they want. No accounts.
- Every doubt or answer can be anonymous or carry a name you type. Anonymous is the default, and anonymous answers get a random nickname (Cosmic Otter 42).
- Anyone can mark an answer "Helpful", and the asker can accept the one that solved it.
- "Same doubt" shows which questions the room shares. The board refreshes every 4 seconds.

## Run it

Needs Node 22.13 or newer. Nothing else to set up.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Everything is saved in one file, `.data/doubts.db`. Stop the app and delete `.data/` to clear the board.

For a real webinar use `npm run build`, then `npm start`. Host it somewhere with a disk that persists (your laptop works, Vercel doesn't).

`npm test` builds the app and runs the API tests.
