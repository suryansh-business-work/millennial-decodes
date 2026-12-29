Six turtles are standing on each other's backs, and not one of them is happy about it. The order is a mess. A tiny one sits on a huge one, which squashes a small one, which stands on the biggest of them all.

Skip, a beach bird with a straw hat and a very large paddle, walks past and offers to help. "Four flips," says Skip. "Easy!"

![Skip the beach bird holds a paddle next to a wobbly pile of six turtles](images/easy.jpg "Skip looks at the pile for two seconds and names a number.")

Tiny Dot, the yellow turtle at the very top, doesn't even look down. "Nobody can."

![Tiny Dot sits on top of the pile and says that nobody can](images/nobody-can.jpg "Dot has not tried a single flip, and is still completely sure.")

So they make a bet. If Skip needs more than four flips, Skip carries the whole pile down to the sea.

![A wooden board above the turtles reads Loser carries everyone](images/loser.jpg "The stakes. Six turtles are heavier than they look.")

It's a silly bet with a serious question inside. Trying and failing only proves that *you* failed. How can Dot know that **nobody** will ever do it in four?

## The rules of the pile

Number the turtles by size, from 1 for the smallest to 6 for the biggest. From top to bottom, the pile reads **1, 5, 2, 6, 3, 4**. The goal is the smallest on top and the biggest at the bottom: 1, 2, 3, 4, 5, 6.

![The numbered pile 1, 5, 2, 6, 3, 4 next to a board that shows the goal, 1 to 6](images/goal.jpg "The pile on the left, the goal on the board.")

There is only one move. Push the paddle in anywhere, and everything above it turns over as one block. The turtles below the paddle stay where they are.

![Skip flips the top four turtles with the paddle while two turtles stay below](images/flip-one.jpg "One flip: everything above the paddle turns over together.")

If you have ever made pancakes, you know this move. The puzzle is called **pancake sorting**, and it was first printed in 1975 as a story about a waiter with a messy stack of pancakes. The mathematician Jacob E. Goodman signed it with the name ["Harry Dweighter"](https://en.wikipedia.org/wiki/Pancake_sorting). Say it aloud, and you get "harried waiter".

## The plan everybody finds first

Skip starts with the obvious method, and it's a good one:

1. Find the biggest turtle that isn't in its place yet.
2. Flip so that it comes to the top.
3. Flip again so that it goes down to its place.
4. Repeat with the next biggest.

This always works, for any pile. It's also slow, because nearly every turtle costs two flips. On this pile Skip needs **nine**, and finishes too dizzy to stand straight.

![The pile is sorted, but the counter shows nine flips and Skip is dizzy](images/nine-flips.jpg "Sorted at last. Nine flips, and a very dizzy bird.")

Nine is more than four. But that only tells us that this plan is slow. Maybe a clever plan would do it in four.

## Trying everything, or not

Here's one honest way to settle it: try every possible set of four flips.

A pile of six has five useful places for the paddle. Under the top turtle alone nothing changes, so you can flip the top two, three, four, five or all six. That gives five choices for the first flip, five for the second, and so on:

5 × 5 × 5 × 5 = **625 ways**

![Skip stands under a glowing fan of branches with the text 5 × 5 × 5](images/ways.jpg "Every flip multiplies the number of paths by five.")

A computer goes through 625 paths before you can blink. But the trick doesn't last. For a pile of 20 turtles and 15 flips, there are 19 choices each time, and the number of paths has 20 digits.

Dot has tried none of them. Dot is lying on a towel with a coconut drink.

![Tiny Dot relaxes on a striped towel at night with a drink and a lantern](images/dot-relaxes.jpg "Dot's method takes much less energy than 625 attempts.")

## Don't look at the turtles, look at the gaps

Dot's idea is to stop watching the turtles and count something else: the places where two of them touch.

In the finished pile, every turtle sits next to its neighbour in size. 1 touches 2, 2 touches 3, and so on. So for each gap, ask one question: **are these two neighbours in size?**

![The turtles seen from above in the sand, with their numbers and a sign that says Sand](images/good-gap.jpg "Seen from above, it's easier to check who is next to whom.")

3 next to 4 is a good gap. 6 next to 3 is a wrong one, because those two should not be touching.

![Turtle 3 sits next to turtle 4 with a green shell marking the good gap](images/wrong-gap.jpg "A green shell marks a good gap: 3 and 4 belong together.")

And there's one gap that people forget. The sand at the bottom counts too, and the sand wants to touch the biggest turtle. Right now it's touching number 4, so that gap is wrong as well.

![Skip points at a sign reading Sand next to turtle 4](images/sand.jpg "The last gap is the one between the bottom turtle and the beach.")

Here is the full count:

| Gap | Neighbours in size? | Result |
|---|---|---|
| 1 and 5 | No | Wrong |
| 5 and 2 | No | Wrong |
| 2 and 6 | No | Wrong |
| 6 and 3 | No | Wrong |
| 3 and 4 | Yes | Good |
| 4 and the sand | No, the sand wants 6 | Wrong |

**Five wrong gaps.** In the finished pile there are zero.

## The one thing a flip can't do

Now watch what a flip really does. Take the block above the paddle and turn it over. Inside the block, everybody still touches the same turtles as before, only upside down. Below the paddle, nothing has moved at all.

So a flip changes exactly **one gap**: the one where the paddle went in.

![The flipped turtles are in the air while the starfish that mark wrong gaps stay with them](images/only-one.jpg "The starfish mark wrong gaps. The ones inside the block simply turn over with it.")

That's the whole proof. One flip can repair one wrong gap at best. There are five wrong gaps. So you need at least five flips, whatever your plan is and however clever you are.

![A sign says At least 5 flips, with five starfish and cards for the first flips](images/five-needed.jpg "Five starfish, and each flip can remove only one.")

Four flips are not just difficult. They are impossible, and nobody had to try a single one of the 625 paths to know it.

Mathematicians call this a **lower bound**. It's a floor that no method can go below. Programmers use the same kind of argument to show that no program can sort a long list by comparing pairs [faster than a certain limit](https://en.wikipedia.org/wiki/Comparison_sort). It saves you from searching for something that doesn't exist.

## Doing it in exactly five

A floor of five doesn't promise that five is enough. Someone still has to do it. The gaps also give us a better plan:

1. Look at the turtle on top.
2. Find the turtle that is one size bigger.
3. Push the paddle in right above that one and flip. Now the two are touching, and a wrong gap has become a good one.
4. If the biggest turtle is on top, flip the whole pile, so it lands on the sand.

![The top turtle is marked, and so is the place above turtle 2, with the counters at Wrong 5 and Flips 0](images/top-turtle.jpg "Turtle 1 is on top, so the paddle goes in right above turtle 2.")

For our pile it goes like this:

| Flip | Turtles turned | Pile from top to bottom | Wrong gaps left |
|---|---|---|---|
| Start | | 1 5 2 6 3 4 | 5 |
| 1 | Top 2 | 5 1 2 6 3 4 | 4 |
| 2 | Top 3 | 2 1 5 6 3 4 | 3 |
| 3 | Top 4 | 6 5 1 2 3 4 | 2 |
| 4 | All 6 | 4 3 2 1 5 6 | 1 |
| 5 | Top 4 | 1 2 3 4 5 6 | 0 |

![The sorted pile with confetti and the counters at Wrong 0 and Flips 5](images/done.jpg "Zero wrong gaps, five flips. The crabs are delighted.")

Every flip repaired a gap, and not one was wasted. We know that five is the minimum, and we have a way to do it in five. The case is closed, and Skip has lost.

You can try it with six playing cards or six books. Lay out 1 5 2 6 3 4 and follow the table.

## Some piles are nastier

It would be lovely if the number of wrong gaps were always the answer. It isn't. Look at this pile: **4, 6, 2, 1, 5, 3**.

![A grumpy pile reading 4, 6, 2, 1, 5, 3 next to a sign that says 5 wrong gaps](images/nasty.jpg "This one has five wrong gaps as well, but it doesn't play fair.")

It also has five wrong gaps, so five is still the floor. But if you try the plan, it gets stuck after the first flip. Turtle 1 is on top, and turtle 2 is already right below it. There's nothing good left to repair from there, so you have to spend a flip that repairs nothing.

We checked this pile with a small computer program that tries everything, and the true answer is **six**. For six turtles, no pile at all needs more than seven.

So the gap count tells you what is impossible. It doesn't always tell you what is possible.

## The young man who wrote the paper

How bad can the nastiest pile get? In 1979 two people published an answer in a paper called "Bounds for Sorting by Prefix Reversal". One was the computer scientist Christos Papadimitriou. The other was a student named William H. Gates. Yes, **that** Bill Gates.

![A scroll shows the title Bounds for Sorting by Prefix Reversal, W. Gates and C. Papadimitriou, 1979](images/gates.jpg "Before the software company became famous, there was a paper about flipping piles.")

They showed that a pile of *n* never needs more than about (5n + 5) / 3 flips. That record stood for around thirty years, until a team at the University of Texas at Dallas [brought it down to about 18/11 of n](https://en.wikipedia.org/wiki/Pancake_sorting).

And the exact number for the worst pile? People have worked it out only for small piles. The [published list](https://oeis.org/A058986) stops at 19, where the worst case takes 22 flips.

For 100 turtles, we know that the worst pile needs somewhere between roughly 107 and 164 flips. Nobody knows the exact number.

![Skip shrugs next to a very tall pile under a sign that says 100 turtles](images/hundred.jpg "A hundred turtles. Nobody on Earth knows how bad it can get.")

Finding the shortest way for any given pile is hard too. In 2011 three researchers proved that it's [NP-hard](https://arxiv.org/abs/1111.0434), which means that no fast method is known that always works, and most experts don't expect one.

## What the turtles teach

This isn't only a beach game. When biologists compare two species, they often find the same genes in a different order, because pieces of DNA were turned around over time. Counting the places where neighbours no longer match gives them a floor for how many turns it took. They call those places **breakpoints**. Dot calls them wrong gaps.

The bigger lesson is about the word "impossible". People often say it when they are tired of trying. A real "impossible" needs a reason that covers every attempt, including the ones nobody has made yet. If you like that way of thinking, try the [thousand bottles and ten frogs](/blog/thousand-bottles-ten-frogs-puzzle) or the [two eggs and the tall building](/blog/two-eggs-puzzle-explained). In both, counting beats guessing.

As for Skip, a bet is a bet. The bird picks up all six turtles, neatly sorted, and walks into the water. It goes very well until somebody sneezes.

![Skip carries all six sorted turtles on top of its head](images/pays-up.jpg "Skip pays up. The pile is in perfect order, for now.")

Now the pile is a mess again: **4, 1, 5, 6, 2, 3**.

![A new pile reading 4, 1, 5, 6, 2, 3 with question marks at every gap](images/new-pile.jpg "A new pile, and a question mark at every gap.")

Don't flip anything yet. Just look at the gaps, and don't forget the sand. How many wrong gaps do you count?
