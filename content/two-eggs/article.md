Two eggs. Thirty-six windows. Eight drops are always enough.

![Ember, a small green dragon, leans out of window 18 of a stone tower. A sign says 8 drops, always enough](images/eight-drops.jpg "She has read the sign. She doesn't believe it yet.")

Ember is a small dragon with a tall tower and two eggs. They're made of clay, so nobody gets hurt in this story. She wants to know the highest window from which an egg survives the fall. Below that line it always lands safely. Above it, it always cracks.

![The tower with a line across: safe windows below, windows where the egg cracks above](images/the-job.jpg "Somewhere there is a line. Find it.")

The rules are short. If an egg lands safely, she can use it again. If it cracks, it's gone.

![On the left an egg that landed safely, with the words use again. On the right a broken one](images/use-again.jpg "Left: reusable. Right: confetti.")

How many drops does she need to be certain, even if everything goes wrong? If you'd like to try it yourself, stop here. Take a piece of paper. The rest of the tower isn't going anywhere.

## Meet Jinx

Before we start, we have to talk about luck. You could begin at window 23, then try 24, and be done after two drops, if the line happens to be there. That's not a plan. That's a lottery ticket.

So there's a cloud in this story, and his name is Jinx. He's pure bad luck. He looks at your plan and always chooses the answer that hurts you most.

![Jinx, a dark cloud with a grin and a lightning bolt, floats above Ember and Grandma Scale](images/jinx.jpg "Always there. Never invited.")

A plan only counts by how it does against Jinx. In computer science this is called the *worst case*, and it's a rather healthy way to think. It doesn't ask how fast something is on a good day. It asks what you can promise.

## First idea: start in the middle

Ember does what many of us would do. She cuts the problem in half and flies to window 18.

![Ember at window 18, ready to drop the first egg](images/window-eighteen.jpg "Half and half. Sounds clever.")

It cracks. Of course it does, Jinx is watching.

![The first egg lies broken at the foot of the tower](images/one-egg-left.jpg "One egg left. The mood changes.")

Now look at what she has. One egg, and seventeen windows below that she knows nothing about. She can't jump any more. If she tried window 9 and it broke too, she'd have no egg left and still wouldn't know the line. So she has to go up from the bottom, one window at a time: 1, 2, 3, and so on up to 17.

![Ember has crawled all the way up, and the counter says 18 drops](images/seventeen.jpg "Eighteen. Her wings hurt.")

One drop plus seventeen makes eighteen.

Halving is a wonderful method when a wrong guess costs nothing. That's how you look up a word in a dictionary. Here a wrong guess costs an egg, and she only has two. That one difference breaks the whole method, and it's the part people trip over.

## Second idea: equal steps

All right, smaller jumps then. Six windows each time: 6, 12, 18, 24, 30, 36. If the first egg cracks, there are only five windows in between to check with the second one.

![Ember flies up in equal jumps of six](images/equal-steps.jpg "Neat. Regular. Suspicious.")

That's much better. But watch Jinx. He doesn't break the egg at 6, that would be too kind. He waits. Six, twelve, eighteen, twenty-four, thirty: all safe. Then, at the very top, crack.

![Jinx waits until window 36, then the egg cracks, and the climb starts again at 31](images/nine-drops.jpg "He had time.")

Six drops to get there, then windows 31 to 35 one by one. Eleven altogether.

Do you see where it hurts? If the egg breaks early, she's finished quickly. If it breaks late, she has already spent a lot of drops and *still* has the same five windows to check. The plan is generous at the bottom and expensive at the top. Jinx simply goes where it's expensive.

## The trick: every jump gets one shorter

Grandma Scale turns the question round. Don't ask how many drops you need. Say: *I have eight drops. How far can I get?*

![Eight burning candles on a shelf, and the sign says 8 drops left](images/candles-eight.jpg "One candle, one drop.")

With eight drops, the first jump can go to window 8. Not higher. Because if the egg cracks there, windows 1 to 7 are open, and she has exactly seven drops left. It fits.

![The egg cracked at window 8, with Ember above and Jinx beside her](images/cracks-at-eight.jpg "Crack. But this time she smiles.")

![Seven windows below, and seven drops are left](images/seven-left.jpg "Exactly enough. Not one more.")

If it survives, one candle has gone out. Seven drops are left. So the next jump may only be seven windows long.

![One candle is out, seven drops are left, and the next row has only seven windows](images/candles-six.jpg "Every safe landing costs a candle too.")

This is the sentence the whole puzzle hangs on: *a safe landing isn't free.* It uses up a drop. So the stretch you may leave open has to shrink by one each time.

From 8 she flies to 15. If it cracks there, six windows are open (9 to 14) and six drops are left. Two used plus six makes eight. Again.

![At window 15: six windows, six drops left, 2 plus 6 is 8](images/fifteen.jpg "Different window, same total.")

## The staircase

Then she jumps six, five, four, three, two, one. That takes her to windows 8, 15, 21, 26, 30, 33, 35 and 36.

And now put each jump in a row and stack the rows.

![The windows as a staircase: eight in the bottom row, one at the top, 36 altogether](images/staircase.jpg "The tower was a staircase the whole time.")

8 + 7 + 6 + 5 + 4 + 3 + 2 + 1 = 36. It fits exactly. The green windows on the right are the ones for the first egg. The dark ones to their left belong to the second egg, in case it's needed.

Now let Jinx choose. Any window he likes.

![Jinx strikes windows 20 and 29, and both times it adds up to 8](images/zapped.jpg "3 + 5 = 8. 5 + 3 = 8. He is getting nervous.")

Say the first egg cracks at 21. That was the third drop, five are left, and there are five windows to check. At 30 it was the fifth drop, three are left, for three windows. Wherever he strikes, it adds up to eight. He has no expensive place left to go to.

| Plan | Worst case for 36 windows |
|---|---|
| One by one from the bottom | 36 |
| Start in the middle | 18 |
| Equal steps of six | 11 |
| Jumps that shrink by one | 8 |

Can it be done with seven? No. With seven drops the first jump can't go past window 7, the next one is six at the most, and so on. That's 7 + 6 + 5 + 4 + 3 + 2 + 1 = 28 windows. For 36 there are eight missing. So it's not only a good plan, it's the best one there is.

## Now with a hundred

The classic version has a hundred floors, and people still get asked it in job interviews. You don't need a new idea, just a bigger staircase.

Thirteen jumps, from 13 down to 1, make 91. Not enough. Fourteen make 105.

![A big staircase, windows covered: 105 of 100](images/hundred.jpg "Five windows too many. We'll take it.")

So the answer is fourteen, and [the well-known solution](https://brilliant.org/wiki/egg-dropping/) does start at floor 14, then 27, then 39.

You don't have to add it up each time. Two equal staircases, one of them turned upside down, make a rectangle that is *n* high and *n + 1* wide. Half of that is one staircase:

**n × (n + 1) / 2**

For 8 that's 8 × 9 / 2 = 36. For 14 it's 14 × 15 / 2 = 105. Look for the smallest *n* whose staircase is at least as big as your tower, and you have the answer. Numbers like 28, 36, 91 and 105 are called *triangular numbers*, and now you know why.

## And with three eggs?

More eggs mean you can be bolder. With one egg you need a hundred drops for a hundred floors, because you can't risk anything. With two it's fourteen. With three it's nine. With as many as you like it's seven, and then starting in the middle is right after all.

That's the nice bit: the clever idea from the beginning wasn't stupid. It just needed more eggs.

For any number of eggs, programmers let the computer solve the small towers first and build the big ones from those results. That's called *dynamic programming*, and this puzzle is one of the [standard examples](https://www.geeksforgeeks.org/c-program-for-egg-dropping-puzzle-dp-11/amp/) for it.

## What it's good for

Nobody drops eggs from towers for a living. But tests where a failure costs you something are everywhere. How much weight can this shelf take? How many visitors can the website handle before it falls over? How far can you turn the old tap? If breaking it is cheap, halve and be quick. If you only have one or two tries that may go wrong, take big steps first, and make them smaller as your budget shrinks.

And plan for Jinx. You don't have to be a pessimist. You only have to know what you can promise on a bad day.

![Ember and Grandma Scale stand under a green umbrella while Jinx rains on them](images/umbrella.jpg "Prepared. Dry. Slightly smug.")

If you enjoyed this, there's another puzzle where a few tests have to be enough: [a thousand bottles and ten frogs](/blog/thousand-bottles-ten-frogs-puzzle).

Jinx did smash the last egg in the end, by the way. With his own head.

Now it's your turn. The next tower has two hundred windows, and you have two eggs. How many drops? Write it in the comments, and tell us at which window you'd start.
