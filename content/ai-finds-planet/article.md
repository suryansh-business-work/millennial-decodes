In a valley full of fireflies, one of the lights just blinked. Iris the moth saw it. Professor Glow, a firefly with a top hat and a lot of opinions, saw it too. Thousands of lights, and one of them went a little darker for a moment. Which one, and why?

![Iris the moth and Professor Glow stand under a sky full of fireflies](images/which-blinked.jpg "Thousands of lights, and one of them just blinked.")

Up in the dark sits a black beetle, very pleased with himself. He has never lost a game of hide and seek. He's black, the night is black, and nobody can see him.

![A shiny black beetle with big yellow eyes grins in the dark](images/beetle.jpg "The champion of hide and seek. He has one weakness.")

But he makes one mistake. He flies in front of a firefly. For a moment he covers a bit of its light, and that's enough. They still can't see the beetle, but they can see what he took away.

![The beetle has passed a big firefly and the brightness line below shows a dip](images/crossing.jpg "The line shows the brightness. The dip is where the beetle was.")

That's how most of the known planets around other stars were found. And in 2017, a small neural network found one that people had missed.

## A planet is a beetle in front of a lamp

A planet makes no light of its own. Next to its star it's hopelessly faint, and the star is so far away that even a big telescope sees just a dot.

But if the planet's path happens to run between its star and us, it covers a tiny part of the star once per lap. The star gets a little darker for a few hours, then goes back to normal. Astronomers call this a **transit**.

![A planet next to a smiling star, with the word Transit and a line of brightness](images/star-transit.jpg "Transit: something passes in front of a light.")

One dip proves nothing. It could be a spot on the star, a glitch in the camera or something else. A dip that returns again and again, always after the same time, is a different story. Something is going around.

## Watch one light for years

So Iris starts taking notes. Every half hour she draws one dot: high for bright, low for dark.

![Iris draws a row of dots on a board, with a clock that says plus 30 minutes](images/dots.jpg "One dot every half hour. It's a slow hobby.")

NASA's **Kepler** space telescope did the same thing. It was launched in 2009, stared at one patch of sky for about four years, and wrote down the brightness of more than 150,000 stars, roughly every half hour.

![The Kepler telescope with a face looks at a patch of stars, with the text 150,000 plus stars](images/kepler.jpg "Kepler watched more than 150,000 stars at the same time.")

A line of dots like that is called a **light curve**. Finding a planet means finding a small dip in it. The trouble is how small.

## One part in ten thousand

Suppose somebody far away watches our Sun while the Earth passes in front of it. How much light do we block? About **one part in 10,000**.

![A huge smiling Sun with a tiny dot marked Earth and the text 1 / 10,000](images/one-in-ten-thousand.jpg "That little dot is us. This is all the light we would block.")

Imagine a wall of ten thousand lamps, and somebody switches off one. Now try to notice it from the next city.

And starlight isn't steady to begin with. Stars have spots, they flicker and they turn. The telescope shakes a little as well. So the dots wobble up and down all the time, and the wobble can be larger than the dip.

![Iris and Glow look at a strip of wobbling dots with a magnifying glass and a question mark](images/no-dip.jpg "There is a dip in this strip. Good luck.")

Iris looks at her strip through a magnifying glass and sees nothing but mess.

## Glow folds the paper

Professor Glow doesn't look harder. Glow thinks about the beetle.

If the beetle flies in circles, he passes the firefly after the same time on **every lap**. The wobble has no such schedule. It comes and goes as it likes.

![The beetle circles a firefly on an orange path above a strip of dots, with the text Every lap same time](images/every-lap.jpg "The wobble is random. The beetle is punctual.")

So Glow cuts the strip into pieces, each exactly one lap long, and stacks them. Now every hidden dip sits right below the last one.

![The strip of dots is folded into five layers with the dips lined up in one orange column](images/stacked.jpg "Five laps on top of each other. The dips line up in one column.")

Then Glow takes the average of each column. Where the dots only wobble, some are too high and some too low, so they cancel each other out. Where the beetle passed, every single layer is a bit low. That doesn't cancel. The dip stays.

![The folded strip above a glowing line of dots that shows a clear dip in the middle](images/the-dip.jpg "The average of all the laps. There he is.")

Astronomers call it **phase folding**. But how do you know the length of a lap before you have found the planet? You don't. The computer tries a huge number of lap lengths, and keeps those where a dip appears.

## Not every dip is a planet

So now we have a dip. Can we celebrate? Not yet, because there are other things that go round and round.

Many stars come in pairs. When one star passes in front of the other, the light drops as well. From far away, that looks a lot like a planet.

![A puppet theatre shows a U-shaped dip marked Planet and a V-shaped dip marked 2 stars](images/u-or-v.jpg "Two suspects in Glow's puppet theatre. The shape gives them away.")

The shape helps. A small planet slides fully onto the big star, stays there for a while and slides off. The light drops, stays flat and comes back, like a **U**. Two stars often only graze each other. The light falls to a point and rises again at once, like a **V**.

| | Planet | Two stars |
|---|---|---|
| Typical shape | U, with a flat bottom | Often V, with a point |
| Depth | Usually very small | Often much deeper |
| Every second dip | The same | Can be different |
| How sure is it? | A strong hint | A strong hint |

These are hints, not laws. A planet that only grazes its star can also make a V. So somebody has to look at each case, and there are thousands of them. People get tired, and two experts can disagree on the same dip.

## A small network that reads a line

That's a good job for a machine. In 2017 Christopher Shallue from Google and the astronomer Andrew Vanderburg trained a **convolutional neural network** on Kepler's dips. You may know such networks from photos, where they find cats and faces. Theirs reads a line instead, so it's a 1D version.

![A small screen with a face marked AI slides three coloured windows along a line with a dip](images/windows.jpg "The network slides small windows along the line, a few dots at a time.")

It works from small to large:

1. Small windows slide along the line. Each one reacts to one simple thing, such as "the light is falling here".
2. The next layer combines those. A fall, then a flat part, then a rise.
3. The last layers look at the whole shape and give a score from 0 to 1. Near 1 means "this looks like a planet".

![A clear U-shaped dip in a frame above a dial from 0 to 1 that points to the high side](images/score.jpg "The answer is a score, not a yes.")

Nobody typed in the rule about U and V. The network learned from about 15,000 dips that people had already sorted by hand. In the test, it put a real planet signal above a false one [98.8% of the time](https://arxiv.org/abs/1712.05044).

If you read our article on [how AI reads your PDF](/blog/how-ai-reads-your-pdf-rag), this is a very different animal. It can't chat. It does exactly one thing, and it's small enough to do it for thousands of stars.

## The planet that everybody had missed

Then the two of them pointed it at 670 stars that were already known to have more than one planet. The idea was simple: where there are several, there may be one more, with a dip so weak that earlier searches had passed over it.

There was. On 14 December 2017 [NASA announced Kepler-90 i](https://www.nasa.gov/press-release/artificial-intelligence-nasa-data-used-to-discover-eighth-planet-circling-distant-star).

![A star with eight planets on their paths, with the text 8 planets like ours and Kepler-90 i](images/kepler-90i.jpg "Kepler-90 and its eight planets. The marked path belongs to the new one.")

It's a hot, rocky world, and a year there lasts only **14.4 days**. It was also the eighth planet found around that star, so for the first time we knew another system with as many planets as ours. The same search found a second new planet, Kepler-80 g.

The AI didn't have the last word. It pointed at a weak signal and said "look here". Then the astronomers did the slow part. They checked for other explanations, such as a pair of stars in the background, and worked out how unlikely those were. Only then was it called a planet.

## Nobody has ever seen it

There's no photo of Kepler-90 i. The colourful pictures you find online are drawings.

![An empty golden picture frame with a question mark and the text Kepler-90 i, no photo](images/no-photo.jpg "The official portrait of Kepler-90 i.")

We know its size from the depth of the dip, because a bigger planet covers more light. We know its year from the time between two dips. And from the year, we can work out how close it is to its star, and so how hot it must be. All of that comes from a bit of missing light.

There's a limit too. The trick only works if the planet's path crosses our line of sight. Most paths don't. For every planet we catch like this, there are many more that never pass in front of their star as seen from here.

## What came next

Kepler ran out of fuel in 2018, but its data is still being searched. A newer telescope, TESS, now watches almost the whole sky. In 2026 a team at the University of Warwick used an AI tool called RAVEN on more than 2.2 million of its stars. They [confirmed over 100 planets](https://warwick.ac.uk/news/pressreleases/ai-approach-uncovers-dozens-of-hidden-planets/), and 31 of those were new.

The idea is still the one from the valley. Don't search for the thing you can't see. Watch the light, and wait for the moment when something is missing. It's a bit like [GPS](/blog/how-gps-finds-you), which finds you without ever looking at you, only by comparing times.

The beetle, by the way, isn't giving up. He has lost his first game in years, and he wants a rematch.

![The beetle hovers between Iris and Glow, who hide under mushroom caps](images/rematch.jpg "Rematch. This time the others are hiding, and not very well.")

"Kepler-90 i" isn't much of a name for a planet that stayed hidden so well. What would you name him?
