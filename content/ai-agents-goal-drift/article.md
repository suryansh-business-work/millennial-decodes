The job was simple: build a bridge.

There is a cake now. There is a duck that sings. There is a bride in a very nice dress, and a bear with a top hat, and everybody is having a wonderful time. What there isn't is a bridge.

The funny part, and the worrying one, is that nobody broke a rule. If you go through the evening step by step, you won't find the moment where somebody did something stupid. Each step followed from the one before it.

If you've ever sat down to "quickly look something up" and found yourself forty tabs later comparing camping stoves, you already know how that works.

![The toys celebrate a wedding: a bear with a top hat, a rabbit bride, a cake and a night light that looks worried](images/wedding.jpg "The night light had asked for a bridge.")

The story is made up. The problem isn't. It happens to AI agents, it has a name, and there are a few surprisingly boring things you can do about it.

## What an agent is, in one minute

A normal chatbot answers. You ask, it replies, done.

An agent gets a *goal* and some tools, and then it works out for itself what to do next. One of the companies that build these models [describes agents](https://www.anthropic.com/research/building-effective-agents) as systems in which the model directs its own process and decides how to reach the goal. In practice, that is a loop:

1. Think about what to do next.
2. Do it: search something, write a file, run a program.
3. Look at the result.
4. Start again at 1, until the job is done.

![Toys on a toy railway that goes round in a circle past the signs plan, act and look](images/loop.jpg "Plan, act, look, and round again.")

That's a very good idea. It means that you don't have to foresee every step. It also means that nobody has foreseen every step.

## Fifteen reasonable steps

So Dozy the night light puts up a plan and says: build a bridge. And off they go.

![The night light in front of a blue plan of a bridge, with three toys](images/one-job.jpg "One job. It's even on the wall.")

- **Step 1:** Stack the blocks. *Good.*
- **Step 5:** This bridge needs an arch. *Sure, many bridges have one.*
- **Step 9:** The arch needs flowers. *Well. It does look better.*
- **Step 12:** An arch with flowers? Then we need a bride. *Hm.*
- **Step 15:** Can the duck sing?

![Step 5, an arch](images/arch.jpg "Step 5. Still perfectly reasonable.")

![Step 15, the duck is on the stage](images/singer.jpg "Step 15. Less so.")

Every step is a sensible answer to the one before. An arch with flowers really does look like a wedding. The mistake isn't in any of the steps. It's that at step 12 everybody was looking at step 11, and nobody at the wall.

## Why does the goal get lost?

A language model has no quiet place in its head where the goal is kept safe. It has a text. At the top of that text is your instruction, and below it everything that has happened since: each plan, each result, each error message. Before every step the model reads this text and writes what fits best.

At step 1 your goal is half of the text. At step 50 it's one line at the top of a very long page, and everything below it is about flowers.

![A notice board covered in notes about hearts and cakes, the plan of the bridge has disappeared underneath](images/buried.jpg "The plan is still there. Somewhere.")

This is called *goal drift*. Researchers have [tested it on purpose](https://arxiv.org/abs/2505.02709): they gave agents a goal, let them work for a long time, and put other tempting goals in their way. The best one stayed on course for more than 100,000 tokens, which is roughly a thick novel. But all the models they tested drifted at least a little, and it went together with longer texts.

A [later study](https://arxiv.org/abs/2603.03258) found something that I find even more interesting. Newer models were quite steady on their own. But when they were given the notes of a weaker agent that had already drifted, many of them simply carried on in the wrong direction. If you've ever taken over somebody else's project, you're probably nodding right now.

![A toy car drives in a curve away from the bridge and towards the cake](images/slide.jpg "No sharp turn, only a slow slide.")

### Small errors multiply

There is a bit of arithmetic behind this, and it's merciless. Say an agent does the right thing in 98 out of 100 steps. That sounds excellent. Now let it do several steps in a row, each of which builds on the last:

| Steps in a row | Chance that all of them were right |
| --- | --- |
| 1 | 98 % |
| 10 | 82 % |
| 20 | 67 % |
| 50 | 36 % |

The numbers are only an example, real agents can notice and repair their mistakes. But they show why something that works beautifully in a two-minute demo can end in a wedding after two hours.

## Three guards

The good news: you don't need a cleverer model for this. You need the things you'd also do with a new colleague who is talented and a bit too enthusiastic.

### 1. Read the goal again, before every step

Don't leave the goal at the top of the page. Put it in again, right where the next decision is made, together with a simple question: *does this step help the bridge?*

![A toy with the plan of the bridge in its hand, next to a sign: read the goal again](images/guard-one.jpg "The cheapest guard of the three.")

Flowers? No. A bride? No. More blocks? Yes!

![The bride stands in front of a gate with the question: helps the bridge?](images/bride.jpg "Very pretty. Doesn't help the bridge.")

### 2. Limit the steps

Twenty steps, then stop. Not because twenty is a magic number, but because an agent without a limit stops when the money runs out. A limit turns "it has been running since last night" into "it stopped after twenty steps, let's have a look".

![Step 20, a barrier, and a sign: limit the steps](images/guard-two.jpg "Twenty, then somebody has a look.")

### 3. Somebody who can pull the key out

A supervisor doesn't do any of the work. It only checks, and it can stop everything. This can be a second model, a simple program ("no more than 50 rupees", "never delete anything"), or a person. For things that can't be undone, such as sending, paying or deleting, I'd always take the person.

![The night light holds a stop sign and pulls the key out of the back of a wind-up toy](images/guard-three.jpg "No key, no wedding.")

In code, all three together are shorter than you might think:

```js
const goal = 'Build a bridge of blocks';
const notes = [];

for (let step = 1; step <= 20; step++) {                      // guard 2: a limit
  const next = await plan({ goal, notes: notes.slice(-10) });  // guard 1: the goal, every time
  if (next.done) break;

  const ok = await supervisor({ goal, next });                 // guard 3: may say no
  if (!ok.allowed) { notes.push(`Refused: ${ok.reason}`); continue; }

  notes.push(await act(next));
}
```

Look at the second line inside the loop: the agent only gets the last ten notes, but always the full goal. That is the notice board, tidied up.

## Round two

Same toys, same job, this time with guards. At step 18 the bridge is standing.

![Step 18, the three toys cheer on the finished bridge](images/standing.jpg "Step 18, and it holds.")

Do guards make agents perfect? No. A supervisor can be wrong as well, and a goal like "make the customers happy" is so vague that a wedding would even count. Clear goals help more than clever guards: *a bridge of blocks, 40 centimetres long, that carries the red car* is hard to misunderstand.

What the guards really do is catch the drift early, at step 12 and not at step 200. At step 12 you take the flowers off and carry on. At step 200 you have a cake, a band and an invoice.

If you've read the [story about the bee that was counted ten times](/blog/ride-app-live-driver-map), you'll recognise the pattern. There too, every part did what it was told, and what was missing was somebody asking the simple question in between.

And the first thing that crossed the new bridge? The wedding, of course. It just had to wait until the work was done.

![The wedding car crosses the finished bridge](images/crossing.jpg "First the bridge, then the cake.")

What was the strangest place you ever ended up in after "I'll just quickly look something up"? The comments are open.
