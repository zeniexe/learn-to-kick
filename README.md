# Learn to kick

A body with real weight teaches itself to kick while you watch. The first try, it falls on its back. A few seconds and a few thousand tries later, it kicks, lands and stays on its feet.

![A figure made of light falls over, practices, then kicks and does a double backflip](pictures/learning.gif)

## Run it

```
npm start
```

Open http://localhost:8080 and press **Learn it from nothing**. You need [Node](https://nodejs.org), and there is nothing to install.

- **Show the trained one** plays what it learned after a lot more practice.
- **Shove it** pushes it while it moves, and it has to catch itself.
- Pick another move: push kick, knee, jab cross, uppercut, single, double and triple backflip, walking, running.

You can also train in the terminal: `npm run train -- teep 30` learns the push kick for 30 seconds.

## What is learned and what is not

Nothing on screen is a recording. It starts with a rough idea of the move, meaning where the joints should be and when, the same way you know what a kick looks like before you can do one. Balance, timing, jumping, landing and not falling are the part it has to find.

- **The body** (`body.js`): 12 bones, 75 kilos, muscles with limited strength, joints that stop where yours do, and a floor with friction. It is simulated 240 times a second, seen from the side.
- **The learning** (`learn.js`): it makes 20 small random changes, tries each one both ways, keeps leaning toward what fell less, and repeats. This is a known method called augmented random search. There is no AI library and no graphics card involved.
- **Getting harder:** once it stops falling, it gets shoved harder.

## How good it gets

At least 100 tries each, starting a little off balance every time:

| Move | Practice tries | Falls with no practice | Falls after |
|---|---|---|---|
| Push kick | 62,720 | 100% | 0% |
| Backflip | 34,800 | 100% | 0% |
| Double backflip | 74,560 | 100% | 0% |
| Triple backflip | 1,606,800 | 100% | 0% |
| Knee strike | 358,640 | 100% | 10% |

The front kick took the most practice, 5,581,120 tries, and still falls about 1 time in 50.

## Tests

```
npm test
```

Checks that it falls with no practice, that the trained moves hold up on tries it never saw, and that a short practice from nothing makes it better.

## Who made this

Zander Covell. I build software by directing AI: I decide what it should do, how it should feel and what it must never do, use every build myself, and send it back until it is right. Claude writes the code and runs most of the tests. This piece comes out of Omen, the system that runs my PC. More at [firstroundleads.com](https://firstroundleads.com).

The code is here to read and run. If you want to use it in something of yours, ask me.
