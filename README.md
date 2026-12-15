# AI Architects · Project 5: One judge (checkpoint)

**See it working:** [https://hecsh.github.io/ai-architects-p5-one-judge/](https://hecsh.github.io/ai-architects-p5-one-judge/). This example site replays real answers recorded from the judges, so you can try the examples without a key. It lives in the `docs` folder; you do not need to change it.

Finished state of Project 5. One thing is working here:

- **A judge.** Type a soccer opinion into the box and press **Ask the judge**. The Pundit scores it out of ten and says why in two sentences.

Use this repo as the starting point for Project 5, or as the catch-up checkpoint for anyone who fell behind.

**Needs a key:** a `GEMINI_API_KEY`, the same kind of key you used in Projects 3 and 4.

## Why this project needs a server

Projects 1 to 4 were just files. The bot ran on a timer, saved the news, and the website showed what was saved. Nobody was waiting for an answer.

This time somebody types and wants an answer straight away. So something has to be awake and listening, and it has to hold the key. The key cannot go in the web page, because anyone can read every file a web page downloads. That something is the server, `scripts/server.mjs`. The browser talks to the server, and only the server talks to the AI.

## How this repo works

| File | What it does |
| --- | --- |
| `index.html` | The web page. A box, a button, and a stage where the judge talks and holds up a score. The browser reads the answer out loud; the **Voices** button turns that off. |
| `config.json` | The settings you change: the topic, what gets sent in, and the judge with their character and rubric. |
| `avatars/` | The Pundit's picture. |
| `scripts/server.mjs` | The server. Hands out the page, and passes each submission to the judge. |
| `scripts/judge.mjs` | The judge. Turns the judge in `config.json` into instructions for the AI, and reads the score out of the answer. |
| `scripts/ai.mjs` | The only file that talks to the AI. If the AI or the hosting ever changes, this is the only file that changes. |
| `.env` | Your secret key. You make this file yourself, and it never gets uploaded. |

## Run it in Google AI Studio

1. **Import into Google AI Studio:**
   - In Google AI Studio, select **Import from GitHub** and provide the repository URL (or fork / template copy).
2. **Link your Gemini API key:**
   - Open the **Settings > Secrets** panel in AI Studio.
   - Add your `GEMINI_API_KEY` (or select your account's Gemini key).
3. **Try the judges:**
   - The server boots automatically in the AI Studio preview window.
   - Type an opinion and press **Ask the judge**!
   - You can also test with the clickable example opinions in Demo mode even before attaching a key.

## Change the judge

Open `config.json`. The judge lives there, not in the code.

```json
"judge": {
  "name": "The Pundit",
  "character": "A loud television pundit. Cares whether a claim is bold and whether it is actually backed up.",
  "avatar": "avatars/pundit.svg",
  "rubric": {
    "9": "a clear claim with two or more specific reasons",
    "5": "a fair opinion resting on one thin reason",
    "2": "a claim with no reasoning, or one that contradicts itself"
  }
}
```

The **rubric** matters most. It tells the judge what a 9, a 5 and a 2 look like. Without it, an AI gives almost everything a 7, because 7 sounds polite. Change a line, save the file, and press the button again. You do not need to restart the server.

The **avatar** is the picture on the judge's card. It lives in the `avatars` folder. It is a drawing, not a photo of a real person, because this page is meant to go on the internet. It has named parts (`av-head`, `av-eyes`, `av-mouth-open` and so on) so the page can make it blink and talk.

## Try these

| Type this | What the judge should think |
| --- | --- |
| Palmer should start ahead of Foden. He has more goal involvements this season and he takes the set pieces. | Clear claim, two reasons. High. |
| Arsenal will win the league because they are good. | One thin reason. Middle. |
| Just play everyone in attack. | No reasoning at all. Low. |

## What is deliberately missing

These gaps are on purpose. Each one is fixed in a later project. If you notice one, you have not made a mistake.

- **There is only one judge.** One judge cannot disagree with anybody, so there is no verdict yet. Project 6 adds two more judges and a verdict.
- **The judge will score anything.** Type an opinion about pizza, or ask it to rate your friend, and it will happily give a score. Project 6 adds rules so it only judges its own topic and never rates a person.
- **Soccer is written into the page.** The heading, the intro and the example in the box all say soccer. Project 7 moves all of that into `config.json` so the same code works for any topic.
- **Odd input gets a score anyway.** One word, nonsense, or a question instead of an opinion still gets a number. Project 8 teaches the judges to ask for more instead.
- **Nobody has checked the judge is fair.** Project 9 adds a set of test opinions with the scores they should get.
- **It only runs in AI Studio.** It is not published as a standalone website yet. Project 9 puts it on the internet.

Part of the JetLearn **AI Architects** course, Project 5.
